import "server-only";

export const AI_BUDGET = {
  DAILY_LIMIT_MICRO_USD: 500_000,
  MONTHLY_LIMIT_MICRO_USD: 10_000_000,
  MAX_RESERVATION_MICRO_USD: 20_000,
  MAX_RETRIES: 0,
} as const;

export const AI_MODEL_PRICING = {
  "gpt-4o-mini": {
    INPUT_MICRO_USD_PER_MILLION: 150_000,
    CACHED_INPUT_MICRO_USD_PER_MILLION: 75_000,
    OUTPUT_MICRO_USD_PER_MILLION: 600_000,
  },
} as const;

export type SupportedAIModel = keyof typeof AI_MODEL_PRICING;
