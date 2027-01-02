import { auth } from "@clerk/nextjs/server";
import { requireUser } from "@/features/auth/action/logged-in-user";
import {
  loadChatMessages,
  saveChatMessages,
} from "@/features/ai/actions/chat-store";
import { prisma } from "@/lib/db";
import { SYSTEM_PROMPT } from "@/features/ai/config/system-prompt";
import {
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";
import { AI_LIMITS } from "@/features/ai/config/limits";
import { getChatModel } from "@/features/ai/config/model";
import { chatRequestSchema } from "@/features/ai/validators/chat-request";
import { moderateMessage } from "@/features/ai/services/moderation";
import { checkRateLimit } from "@/features/ai/services/rate-limiter";
import { consumeDailyQuota } from "@/features/ai/services/daily-quota";

export async function POST(req: Request) {
  //protect the route
  await auth.protect();

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  const validation = chatRequestSchema.safeParse(body);

  if (!validation.success) {
    return Response.json(
      {
        error: "Invalid chat request.",
        message: validation.error.issues[0]?.message,
      },
      { status: 400 },
    );
  }

  const { message, id: conversationId } = validation.data;

  //step 3 & 4 Authenticate and get current logged in user
  const loggedInUser = await requireUser();

  // step 5 : Verify conversation ownership
  // We use find first instaed of unique here as we dont have unique indexes of this message and conversation.
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      userId: loggedInUser.id,
    },
  });

  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  // Enforce per-user rate limiting.
  try {
    const isAllowed = await checkRateLimit(loggedInUser.id);

    if (!isAllowed) {
      return Response.json(
        {
          error: "Too many requests. Please wait a minute before trying again.",
          code: "RATE_LIMIT_EXCEEDED",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(AI_LIMITS.RATE_LIMIT.WINDOW_SECONDS),
          },
        },
      );
    }
  } catch {
    console.error("Rate limit verification failed.");

    return Response.json(
      {
        error: "Unable to process your request. Please try again shortly.",
        code: "RATE_LIMIT_UNAVAILABLE",
      },
      { status: 503 },
    );
  }
  // Validate message content before storing or processing it.
  try {
    const content = message.parts[0].text;

    const isFlagged = await moderateMessage(content);

    if (isFlagged) {
      return Response.json(
        {
          error: "Your message could not be processed. Please rephrase it.",
        },
        { status: 422 },
      );
    }
  } catch {
    console.error("Content moderation failed.");

    return Response.json(
      {
        error: "Unable to verify your message. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  try {
    const quota = await consumeDailyQuota(loggedInUser.id);

    if (!quota.allowed) {
      const retryAfter = Math.max(
        1,
        Math.ceil((quota.resetsAt.getTime() - Date.now()) / 1000),
      );

      return Response.json(
        {
          error: "You have reached your daily message limit.",
          code: "DAILY_QUOTA_EXCEEDED",
          remaining: quota.remaining,
          limit: quota.limit,
          resetsAt: quota.resetsAt,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        },
      );
    }
  } catch {
    console.error("Daily quota verification failed.");

    return Response.json(
      {
        error: "Unable to verify your daily usage. Please try again later.",
        code: "DAILY_QUOTA_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  // Step 6: Load previous messages as the conversation & user are verified

  const previousMessages = await loadChatMessages(
    conversation.id,
    loggedInUser.id,
  );

  // step 7 check if messages are previously saved else save the new message
  const alreadySaved = previousMessages.some(
    (storedMessage) => storedMessage.id === message.id,
  );

  if (!alreadySaved) {
    await saveChatMessages(conversation.id, loggedInUser.id, [message]);
  }

  // fetch all the messages from conversation
  const messages = alreadySaved
    ? previousMessages
    : [...previousMessages, message];

  const contextMessages = messages.slice(-AI_LIMITS.MAX_CONTEXT_MESSAGES);

  // step 8 prepare and start streaming

  const streamResult = streamText({
    model: getChatModel(conversation.model),
    system: SYSTEM_PROMPT,
    // this is used to convert the messages received by user to model compatible format
    messages: await convertToModelMessages(contextMessages),
    maxOutputTokens: AI_LIMITS.MAX_OUTPUT_TOKENS,
  });
  // step 9 this is to continue stream even if user closed conversation or killed the app
  streamResult.consumeStream();

  // step 10 now create the response format from UI message stream, and transform this stream to Server Side Events format
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: streamResult.stream,
      originalMessages: messages,
      /* incase if you dont have an existing message id create a msg id on the go
             and keep size 16 as that matches our uuid and cuid that we set earlier
             'msg' as unique identifer to get the messages generated here */
      generateMessageId: createIdGenerator({ prefix: "msg", size: 16 }),

      //step 11 finally save the messages in databse upon stream end
      onEnd: async ({ messages: finalMessages }) => {
        try {
          await saveChatMessages(
            conversation.id,
            loggedInUser.id,
            finalMessages,
            {
              updateTitle: false,
            },
          ); //donot update the title of this conversation
        } catch {
          console.error(
            "Failed to save chat messages after stream completion.",
          );
        }
      },
    }),
  });
}
