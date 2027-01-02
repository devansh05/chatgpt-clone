import { z } from "zod";

import {
  CHAT_ERRORS,
  type ChatErrorAction,
  type ChatErrorCode,
} from "@/features/ai/config/errors";

const chatErrorSchema = z.object({
  code: z.string(),
  retryAfter: z.number().int().positive().optional(),
  resetsAt: z.iso.datetime().optional(),
});

export type ParsedChatError = Readonly<{
  code: ChatErrorCode;
  message: string;
  action: ChatErrorAction;
  retryAfter?: number;
  resetsAt?: string;
}>;

function isChatErrorCode(value: string): value is ChatErrorCode {
  return Object.hasOwn(CHAT_ERRORS, value);
}

function resolveChatError(
  code: ChatErrorCode,
  options?: {
    retryAfter?: number;
    resetsAt?: string;
  },
): ParsedChatError {
  const { message, action } = CHAT_ERRORS[code];

  return {
    code,
    message,
    action,
    retryAfter: options?.retryAfter,
    resetsAt: options?.resetsAt,
  };
}

export function parseChatError(error: unknown): ParsedChatError {
  // Handle unexpected error formats.
  if (!(error instanceof Error)) {
    return resolveChatError("INTERNAL_ERROR");
  }

  const message = error.message.trim();

  // Handle recognised streaming error codes.
  if (isChatErrorCode(message)) {
    return resolveChatError(message);
  }

  // Handle known browser network failures.
  if (
    error instanceof TypeError &&
    [
      "Failed to fetch",
      "NetworkError when attempting to fetch resource.",
      "Load failed",
    ].includes(message)
  ) {
    return resolveChatError("NETWORK_ERROR");
  }

  // Handle structured API error responses.
  try {
    const parsed: unknown = JSON.parse(message);

    const validation = chatErrorSchema.safeParse(parsed);

    if (!validation.success) {
      return resolveChatError("INTERNAL_ERROR");
    }

    const { code, retryAfter, resetsAt } = validation.data;

    if (!isChatErrorCode(code)) {
      return resolveChatError("INTERNAL_ERROR");
    }

    return resolveChatError(code, {
      retryAfter,
      resetsAt,
    });
  } catch {
    return resolveChatError("INTERNAL_ERROR");
  }
}