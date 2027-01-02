import { auth } from "@clerk/nextjs/server";

import {
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";

import { withPrisma } from "@/lib/db";
import { requireUser } from "@/features/auth/action/logged-in-user";

import {
  loadChatMessages,
  saveChatMessages,
} from "@/features/ai/actions/chat-store";

import { SYSTEM_PROMPT } from "@/features/ai/config/system-prompt";
import { AI_LIMITS } from "@/features/ai/config/limits";
import { AI_BUDGET } from "@/features/ai/config/budget";

import type { ChatErrorCode } from "@/features/ai/config/errors";

import { getChatModel, resolveChatModel } from "@/features/ai/config/model";

import { chatRequestSchema } from "@/features/ai/validators/chat-request";
import { moderateMessage } from "@/features/ai/services/moderation";
import { checkRateLimit } from "@/features/ai/services/rate-limiter";
import { reserveBudget } from "@/features/ai/services/budget-reservation";

import {
  settleBudget,
  releaseBudget,
} from "@/features/ai/services/budget-settlement";

import { createErrorResponse } from "@/features/ai/utils/create-error-response";

/**
 * Release an unused budget reservation when generation
 * has definitely not started.
 */
async function releaseUnusedBudget(reservationId: string): Promise<void> {
  try {
    await releaseBudget(reservationId);
  } catch {
    console.error("Budget release failed.", {
      reservationId,
    });
  }
}

export async function POST(req: Request) {
  try {
    // 1. Authenticate the request.
    const { userId } = await auth();

    if (!userId) {
      return createErrorResponse("UNAUTHORIZED");
    }

    // 2. Parse the request body.
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return createErrorResponse("INVALID_REQUEST");
    }

    // 3. Validate the incoming message.
    const validation = chatRequestSchema.safeParse(body);

    if (!validation.success) {
      const isMessageTooLong = validation.error.issues.some(
        (issue) => issue.code === "too_big" && issue.path.at(-1) === "text",
      );

      return createErrorResponse(
        isMessageTooLong ? "MESSAGE_TOO_LONG" : "INVALID_REQUEST",
      );
    }

    const { message, id: conversationId } = validation.data;

    // 4. Retrieve the authenticated database user.
    // 4. Retrieve the authenticated database user.
    // 5. Verify conversation ownership.
    let chatContext;

    try {
      chatContext = await withPrisma(async (db) => {
        const loggedInUser = await requireUser(db);

        const conversation = await db.conversation.findFirst({
          where: {
            id: conversationId,
            userId: loggedInUser.id,
          },
          select: {
            id: true,
            model: true,
          },
        });

        return { loggedInUser, conversation };
      });
    } catch {
      console.error("Chat context retrieval failed.");

      return createErrorResponse("DATABASE_UNAVAILABLE");
    }

    const { loggedInUser, conversation } = chatContext;

    if (!conversation) {
      return createErrorResponse("CONVERSATION_NOT_FOUND");
    }

    // 6. Enforce per-user rate limiting.
    try {
      const isAllowed = await checkRateLimit(loggedInUser.id);

      if (!isAllowed) {
        return createErrorResponse("RATE_LIMIT_EXCEEDED", {
          retryAfter: AI_LIMITS.RATE_LIMIT.WINDOW_SECONDS,
        });
      }
    } catch {
      console.error("Rate limit verification failed.");

      return createErrorResponse("RATE_LIMIT_UNAVAILABLE");
    }

    // 7. Moderate incoming content.
    try {
      const content = message.parts[0].text;
      const isFlagged = await moderateMessage(content);

      if (isFlagged) {
        return createErrorResponse("CONTENT_FLAGGED");
      }
    } catch {
      console.error("Content moderation failed.");

      return createErrorResponse("MODERATION_UNAVAILABLE");
    }

    // 8. Resolve the supported AI model.
    const model = resolveChatModel(conversation.model);

    // 9. Retrieve conversation history.
    let previousMessages;

    try {
      previousMessages = await loadChatMessages(
        conversation.id,
        loggedInUser.id,
      );
    } catch {
      console.error("Conversation history retrieval failed.");

      return createErrorResponse("DATABASE_UNAVAILABLE");
    }

    // 10. Prepare conversation context.
    const alreadySaved = previousMessages.some(
      (storedMessage) => storedMessage.id === message.id,
    );

    const messages = alreadySaved
      ? previousMessages
      : [...previousMessages, message];

    const contextMessages = messages.slice(-AI_LIMITS.MAX_CONTEXT_MESSAGES);

    const modelMessages = await convertToModelMessages(contextMessages);

    const chatModel = getChatModel(model);

    // 11. Reserve the global budget and consume daily quota.
    let reservationId: string;

    try {
      const reservation = await reserveBudget({
        userId: loggedInUser.id,
        requestId: message.id,
        model,
      });

      if (!reservation.allowed) {
        return createErrorResponse(reservation.reason, {
          resetsAt: reservation.resetsAt,
        });
      }

      reservationId = reservation.reservationId;
    } catch {
      console.error("Budget reservation failed.");

      return createErrorResponse("BUDGET_UNAVAILABLE");
    }

    // 12. Save the incoming user message.
    try {
      if (!alreadySaved) {
        await saveChatMessages(conversation.id, loggedInUser.id, [message]);
      }
    } catch {
      console.error("User message persistence failed.", {
        reservationId,
      });

      await releaseUnusedBudget(reservationId);

      return createErrorResponse("MESSAGE_SAVE_FAILED");
    }

    // 13. Generate the AI response.
    let streamResult;

    try {
      streamResult = streamText({
        model: chatModel,
        system: SYSTEM_PROMPT,
        messages: modelMessages,
        maxOutputTokens: AI_LIMITS.MAX_OUTPUT_TOKENS,
        maxRetries: AI_BUDGET.MAX_RETRIES,

        // 14. Settle the reservation using reported token usage.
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
              cachedInputTokens:
                totalUsage.inputTokenDetails?.cacheReadTokens ?? 0,
            });
          } catch {
            console.error("Budget settlement failed.", {
              reservationId,
            });
          }
        },

        // Log generation failures without exposing provider details.
        onError: ({ error }) => {
          console.error("AI generation failed.", {
            reservationId,
            errorType: error instanceof Error ? error.name : "UnknownError",
          });
        },
      });
    } catch {
      console.error("AI stream initialization failed.", {
        reservationId,
      });

      // Retain the reservation when provider usage is uncertain.
      return createErrorResponse("AI_UNAVAILABLE");
    }

    // Continue consuming the model stream on the server.
    void streamResult.consumeStream();

    // 15. Create a UI stream for AI responses and notifications.
    const stream = createUIMessageStream({
      execute: ({ writer }) => {
        writer.merge(
          toUIMessageStream({
            stream: streamResult.stream,
            originalMessages: messages,

            generateMessageId: createIdGenerator({
              prefix: "msg",
              size: 16,
            }),

            // Send only recognised error codes to the client.
            onError: (): ChatErrorCode => {
              return "STREAM_INTERRUPTED";
            },

            // 16. Persist valid assistant responses.
            onEnd: async ({ responseMessage, isAborted, finishReason }) => {
              const isValidFinishReason =
                finishReason === "stop" || finishReason === "length";

              const hasTextContent = responseMessage.parts.some(
                (part) => part.type === "text" && part.text.trim().length > 0,
              );

              if (
                isAborted ||
                !isValidFinishReason ||
                responseMessage.role !== "assistant" ||
                !hasTextContent
              ) {
                console.warn("Assistant response persistence skipped.", {
                  reservationId,
                  isAborted,
                  finishReason,
                });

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

                // Notify the client without modifying chat history.
                writer.write({
                  type: "data-notification",
                  data: {
                    code: "RESPONSE_SAVE_FAILED" satisfies ChatErrorCode,
                  },
                  transient: true,
                });
              }
            },
          }),
        );
      },

      // Sanitise unexpected UI stream failures.
      onError: (): ChatErrorCode => {
        return "STREAM_INTERRUPTED";
      },
    });

    // 17. Return the streaming response.
    return createUIMessageStreamResponse({
      stream,
    });
  } catch {
    console.error("Unexpected chat request failure.");

    return createErrorResponse("INTERNAL_ERROR");
  }
}
