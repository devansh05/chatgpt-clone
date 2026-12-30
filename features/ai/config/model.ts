import "server-only";

import { openai } from "@ai-sdk/openai";

const DEFAULT_CHAT_MODEL = "gpt-4o-mini";

export const getChatModel = (model: string | null) => {
  return openai(model || DEFAULT_CHAT_MODEL);
};
