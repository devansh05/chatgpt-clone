import { CHAT_ERRORS, type ChatErrorCode } from "@/features/ai/config/errors";

type HttpChatErrorCode = {
  [Code in ChatErrorCode]: (typeof CHAT_ERRORS)[Code]["status"] extends number
    ? Code
    : never;
}[ChatErrorCode];

type ErrorResponseOptions = Readonly<{
  retryAfter?: number;
  resetsAt?: Date | null;
}>;

export function createErrorResponse(
  code: HttpChatErrorCode,
  options: ErrorResponseOptions = {},
): Response {
  const { status, message } = CHAT_ERRORS[code];
  const { resetsAt, retryAfter } = options;

  const headers = new Headers();

  const retryAfterSeconds = resetsAt
    ? Math.max(1, Math.ceil((resetsAt.getTime() - Date.now()) / 1000))
    : retryAfter;

  if (retryAfterSeconds !== undefined) {
    headers.set("Retry-After", String(retryAfterSeconds));
  }

  return Response.json(
    {
      code,
      message,
      retryAfter: retryAfterSeconds,
      resetsAt: resetsAt?.toISOString(),
    },
    {
      status,
      headers,
    },
  );
}
