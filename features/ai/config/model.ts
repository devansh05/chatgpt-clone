import { openai } from "@ai-sdk/openai";

const DEFAULT_CHAT_MODEL = "gpt-4o-mini";

export const AI_LIMITS = {
  MAX_OUTPUT_TOKENS: 800,
  MAX_INPUT_CHARACTERS: 2000,
} as const;

export const getChatModel = (model: string | null) => {
  return openai(model || DEFAULT_CHAT_MODEL);
};
