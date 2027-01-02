import "server-only";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AI_LIMITS } from "@/features/ai/config/limits";

const MAX_TRANSACTION_RETRIES = 3;

/**
 * Enforces a sliding window rate limit per authenticated user.
 */
export async function checkRateLimit(userId: string): Promise<boolean> {
  const { MAX_REQUESTS, WINDOW_SECONDS } = AI_LIMITS.RATE_LIMIT;

  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const now = new Date();
          const windowStart = new Date(now.getTime() - WINDOW_SECONDS * 1000);

          // Retrieve the user's existing rate limit record.
          const rateLimit = await tx.rateLimit.findUnique({
            where: { userId },
            select: {
              requestTimes: true,
            },
          });

          // Remove timestamps outside the sliding window.
          const activeRequests =
            rateLimit?.requestTimes.filter(
              (timestamp) => timestamp > windowStart,
            ) ?? [];

          // Reject requests exceeding the configured limit.
          if (activeRequests.length >= MAX_REQUESTS) {
            return false;
          }

          // Record the current request.
          activeRequests.push(now);

          // Create or update the user's rate limit record.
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
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      const isRetryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002");

      if (!isRetryable || attempt >= MAX_TRANSACTION_RETRIES) {
        throw error;
      }

      // Short exponential backoff with jitter.
      const delay = 50 * 2 ** attempt + Math.random() * 50;

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
