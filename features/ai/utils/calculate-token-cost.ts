import "server-only";

import {
  AI_MODEL_PRICING,
  type SupportedAIModel,
} from "@/features/ai/config/budget";

type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
};

const TOKENS_PER_MILLION = BigInt(1_000_000);

export function calculateTokenCost(
  model: SupportedAIModel,
  usage: TokenUsage,
): bigint {
  const pricing = AI_MODEL_PRICING[model];

  const { inputTokens, outputTokens, cachedInputTokens = 0 } = usage;

  const tokenCounts = [inputTokens, outputTokens, cachedInputTokens];

  if (tokenCounts.some((count) => !Number.isSafeInteger(count) || count < 0)) {
    throw new Error("Invalid token usage.");
  }

  if (cachedInputTokens > inputTokens) {
    throw new Error("Cached tokens exceed total input tokens.");
  }

  const uncachedInputTokens = inputTokens - cachedInputTokens;

  const inputCost =
    BigInt(uncachedInputTokens) * BigInt(pricing.INPUT_MICRO_USD_PER_MILLION);

  const cachedInputCost =
    BigInt(cachedInputTokens) *
    BigInt(pricing.CACHED_INPUT_MICRO_USD_PER_MILLION);

  const outputCost =
    BigInt(outputTokens) * BigInt(pricing.OUTPUT_MICRO_USD_PER_MILLION);

  const totalCost = inputCost + cachedInputCost + outputCost;

  return (totalCost + TOKENS_PER_MILLION - BigInt(1)) / TOKENS_PER_MILLION;
}
