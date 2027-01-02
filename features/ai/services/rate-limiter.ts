import "server-only";

import { AI_LIMITS } from "@/features/ai/config/limits";
import { runSerializableTransaction } from "@/lib/transaction";

export async function checkRateLimit(userId: string): Promise<boolean> {
  const { MAX_REQUESTS, WINDOW_SECONDS } = AI_LIMITS.RATE_LIMIT;

  return runSerializableTransaction(
    async (tx) => {
      const now = new Date();

      const windowStart = new Date(now.getTime() - WINDOW_SECONDS * 1000);

      const rateLimit = await tx.rateLimit.findUnique({
        where: { userId },
        select: {
          requestTimes: true,
        },
      });

      const activeRequests =
        rateLimit?.requestTimes.filter(
          (timestamp) => timestamp > windowStart,
        ) ?? [];

      if (activeRequests.length >= MAX_REQUESTS) {
        return false;
      }

      activeRequests.push(now);

      await tx.rateLimit.upsert({
        where: { userId },
        create: {
          userId,
          requestTimes: activeRequests,
        },
        update: {
          requestTimes: activeRequests,
        },
      });

      return true;
    },
    {
      retryUniqueConflict: true,
    },
  );
}
