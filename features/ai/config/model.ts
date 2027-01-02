import "server-only";

import { openai } from "@ai-sdk/openai";

import {
  AI_MODEL_PRICING,
  type SupportedAIModel,
} from "@/features/ai/config/budget";

const DEFAULT_CHAT_MODEL: SupportedAIModel = "gpt-4o-mini";

function isSupportedModel(model: string): model is SupportedAIModel {
  return Object.prototype.hasOwnProperty.call(AI_MODEL_PRICING, model);
}

export function resolveChatModel(model: string | null): SupportedAIModel {
  if (model && isSupportedModel(model)) {
    return model;
  }

  return DEFAULT_CHAT_MODEL;
}

export function getChatModel(model: SupportedAIModel) {
  return openai(model);
}
