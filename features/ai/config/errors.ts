import { AI_LIMITS } from "@/features/ai/config/limits";

export type ChatErrorAction =
  | "EDIT"
  | "RETRY"
  | "WAIT"
  | "SIGN_IN"
  | "REFRESH"
  | "NONE";

type ChatErrorDefinition = Readonly<{
  status: number | null;
  message: string;
  action: ChatErrorAction;
}>;

export const CHAT_ERRORS = {
  // Request validation
  INVALID_REQUEST: {
    status: 400,
    message: "Please check your message and try again.",
    action: "EDIT",
  },

  MESSAGE_TOO_LONG: {
    status: 400,
    message: `Your message exceeds the ${AI_LIMITS.MAX_INPUT_CHARACTERS.toLocaleString("en-US")}-character limit.`,
    action: "EDIT",
  },

  // Authentication and conversation access
  UNAUTHORIZED: {
    status: 401,
    message: "Your session has expired. Please sign in again.",
    action: "SIGN_IN",
  },

  CONVERSATION_NOT_FOUND: {
    status: 404,
    message: "This conversation is no longer available.",
    action: "REFRESH",
  },

  DUPLICATE_REQUEST: {
    status: 409,
    message: "This message has already been submitted.",
    action: "REFRESH",
  },

  // Content moderation
  CONTENT_FLAGGED: {
    status: 422,
    message: "Please rephrase your message and try again.",
    action: "EDIT",
  },

  MODERATION_UNAVAILABLE: {
    status: 503,
    message: "We couldn't verify your message. Please try again shortly.",
    action: "RETRY",
  },

  // Rate limiting
  RATE_LIMIT_EXCEEDED: {
    status: 429,
    message: "You're sending messages too quickly. Please wait a moment.",
    action: "WAIT",
  },

  RATE_LIMIT_UNAVAILABLE: {
    status: 503,
    message: "We couldn't process your request. Please try again shortly.",
    action: "RETRY",
  },

  // Daily quota and global budgets
  DAILY_QUOTA_EXCEEDED: {
    status: 429,
    message: "You've reached your daily message limit.",
    action: "WAIT",
  },

  DAILY_BUDGET_EXCEEDED: {
    status: 429,
    message: "The assistant has reached its daily usage limit.",
    action: "WAIT",
  },

  MONTHLY_BUDGET_EXCEEDED: {
    status: 429,
    message: "The assistant has reached its monthly usage limit.",
    action: "WAIT",
  },

  BUDGET_UNAVAILABLE: {
    status: 503,
    message:
      "The assistant is temporarily unavailable. Please try again later.",
    action: "REFRESH",
  },

  // Database and persistence
  DATABASE_UNAVAILABLE: {
    status: 503,
    message: "We're having trouble accessing your conversation.",
    action: "REFRESH",
  },

  MESSAGE_SAVE_FAILED: {
    status: 500,
    message: "We couldn't save your message. Please refresh your conversation.",
    action: "REFRESH",
  },

  RESPONSE_SAVE_FAILED: {
    status: null,
    message:
      "Your response was generated but couldn't be saved. Please copy it before leaving this conversation.",
    action: "NONE",
  },

  // AI generation
  AI_UNAVAILABLE: {
    status: 503,
    message: "The AI assistant is temporarily unavailable.",
    action: "REFRESH",
  },

  AI_TIMEOUT: {
    status: 504,
    message: "The assistant took too long to respond.",
    action: "REFRESH",
  },

  // Streaming and network
  STREAM_INTERRUPTED: {
    status: null,
    message: "The response was interrupted before it finished.",
    action: "REFRESH",
  },

  NETWORK_ERROR: {
    status: null,
    message: "Connection lost. Check your internet connection.",
    action: "REFRESH",
  },

  // Unexpected failures
  INTERNAL_ERROR: {
    status: 500,
    message: "Something went wrong. Please try again later.",
    action: "REFRESH",
  },
} as const satisfies Record<string, ChatErrorDefinition>;

export type ChatErrorCode = keyof typeof CHAT_ERRORS;
