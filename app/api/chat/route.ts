import { auth } from "@clerk/nextjs/server";

import {
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";

import { prisma } from "@/lib/db";
import { requireUser } from "@/features/auth/action/logged-in-user";

import {
  loadChatMessages,
  saveChatMessages,
} from "@/features/ai/actions/chat-store";

import { SYSTEM_PROMPT } from "@/features/ai/config/system-prompt";
import { AI_LIMITS } from "@/features/ai/config/limits";
import { AI_BUDGET } from "@/features/ai/config/budget";

import { getChatModel, resolveChatModel } from "@/features/ai/config/model";

import { chatRequestSchema } from "@/features/ai/validators/chat-request";
import { moderateMessage } from "@/features/ai/services/moderation";
import { checkRateLimit } from "@/features/ai/services/rate-limiter";
import { reserveBudget } from "@/features/ai/services/budget-reservation";

import {
  settleBudget,
  releaseBudget,
} from "@/features/ai/services/budget-settlement";

export async function POST(req: Request) {
  // 1. Authenticate the request.
  await auth.protect();

  // 2. Parse the request body.
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  // 3. Validate the incoming message.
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

  const loggedInUser = await requireUser();

  // 4. Verify conversation ownership.
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      userId: loggedInUser.id,
    },
    select: {
      id: true,
      model: true,
    },
  });

  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  // 5. Enforce per-user rate limiting.
  try {
    const isAllowed = await checkRateLimit(loggedInUser.id);

    if (!isAllowed) {
      return Response.json(
        {
          error: "Too many requests. Please wait a minute.",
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
        error: "Unable to process your request. Please try again.",
        code: "RATE_LIMIT_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  // 6. Moderate incoming content.
  try {
    const content = message.parts[0].text;

    const isFlagged = await moderateMessage(content);

    if (isFlagged) {
      return Response.json(
        {
          error: "Your message could not be processed. Please rephrase it.",
          code: "CONTENT_FLAGGED",
        },
        { status: 422 },
      );
    }
  } catch {
    console.error("Content moderation failed.");

    return Response.json(
      {
        error: "Unable to verify your message. Please try again shortly.",
        code: "MODERATION_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  // 7. Resolve the supported AI model.
  const model = resolveChatModel(conversation.model);

  // 8. Prepare conversation context.
  const previousMessages = await loadChatMessages(
    conversation.id,
    loggedInUser.id,
  );

  const alreadySaved = previousMessages.some(
    (storedMessage) => storedMessage.id === message.id,
  );

  const messages = alreadySaved
    ? previousMessages
    : [...previousMessages, message];

  const contextMessages = messages.slice(-AI_LIMITS.MAX_CONTEXT_MESSAGES);

  const modelMessages = await convertToModelMessages(contextMessages);

  const chatModel = getChatModel(model);

  // 9. Reserve the global budget and consume daily quota.
  let reservationId: string;

  try {
    const reservation = await reserveBudget({
      userId: loggedInUser.id,
      requestId: message.id,
      model,
    });

    if (!reservation.allowed) {
      const errorMessages = {
        DAILY_QUOTA_EXCEEDED: "You have reached your daily message limit.",
        DAILY_BUDGET_EXCEEDED:
          "Today's application usage limit has been reached.",
        MONTHLY_BUDGET_EXCEEDED:
          "The monthly application usage limit has been reached.",
        DUPLICATE_REQUEST: "This message has already been submitted.",
      };

      const headers = new Headers();

      if (reservation.resetsAt) {
        const retryAfter = Math.max(
          1,
          Math.ceil((reservation.resetsAt.getTime() - Date.now()) / 1000),
        );

        headers.set("Retry-After", String(retryAfter));
      }

      return Response.json(
        {
          error: errorMessages[reservation.reason],
          code: reservation.reason,
          resetsAt: reservation.resetsAt,
        },
        {
          status: reservation.reason === "DUPLICATE_REQUEST" ? 409 : 429,
          headers,
        },
      );
    }

    reservationId = reservation.reservationId;
  } catch {
    console.error("Budget reservation failed.");

    return Response.json(
      {
        error: "Unable to verify application usage. Please try again.",
        code: "BUDGET_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  // 10. Save the incoming user message.
  try {
    if (!alreadySaved) {
      await saveChatMessages(conversation.id, loggedInUser.id, [message]);
    }
  } catch {
    // Generation has not started, so the reservation can be released.
    try {
      await releaseBudget(reservationId);
    } catch {
      console.error("Budget release failed.", {
        reservationId,
      });
    }

    return Response.json(
      {
        error: "Unable to save your message. Please try again.",
        code: "MESSAGE_SAVE_FAILED",
      },
      { status: 500 },
    );
  }

  // 11. Generate the AI response.
  const streamResult = streamText({
    model: chatModel,
    system: SYSTEM_PROMPT,
    messages: modelMessages,
    maxOutputTokens: AI_LIMITS.MAX_OUTPUT_TOKENS,
    maxRetries: AI_BUDGET.MAX_RETRIES,

    // 12. Settle the reservation using reported token usage.
    onEnd: async ({ totalUsage }) => {
      const { inputTokens, outputTokens } = totalUsage;

      if (inputTokens === undefined || outputTokens === undefined) {
        console.error("Token usage unavailable.", {
          reservationId,
        });

        return;
      }

      try {
        await settleBudget(reservationId, {
          inputTokens,
          outputTokens,
          cachedInputTokens: totalUsage.inputTokenDetails?.cacheReadTokens ?? 0,
        });
      } catch {
        console.error("Budget settlement failed.", {
          reservationId,
        });
      }
    },

    onError: () => {
      console.error("AI generation failed.", {
        reservationId,
      });
    },
  });

  // Continue consuming the model stream on the server.
  void streamResult.consumeStream();

  // 13. Stream the response to the client.
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: streamResult.stream,
      originalMessages: messages,

      generateMessageId: createIdGenerator({
        prefix: "msg",
        size: 16,
      }),

      // 14. Persist the generated assistant response.
      onEnd: async ({ responseMessage, isAborted, finishReason }) => {
        if (
          isAborted ||
          finishReason === "error" ||
          responseMessage.role !== "assistant" ||
          responseMessage.parts.length === 0
        ) {
          return;
        }

        try {
          await saveChatMessages(
            conversation.id,
            loggedInUser.id,
            [responseMessage],
            {
              updateTitle: false,
            },
          );
        } catch {
          console.error("Failed to save assistant response.", {
            reservationId,
          });
        }
      },
    }),
  });
}
