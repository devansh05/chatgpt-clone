import "server-only";

import { AI_LIMITS } from "@/features/ai/config/limits";
import { runSerializableTransaction } from "@/lib/transaction";

type DailyQuotaResult = {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetsAt: Date;
};

export async function consumeDailyQuota(
  userId: string,
): Promise<DailyQuotaResult> {
  const limit = AI_LIMITS.DAILY_QUOTA.AUTHENTICATED_USER;

  return runSerializableTransaction(
    async (tx) => {
      const usageDate = new Date();
      usageDate.setUTCHours(0, 0, 0, 0);

      const resetsAt = new Date(usageDate);
      resetsAt.setUTCDate(resetsAt.getUTCDate() + 1);

      const usage = await tx.dailyUsage.findUnique({
        where: {
          userId_usageDate: {
            userId,
            usageDate,
          },
        },
        select: {
          requestCount: true,
        },
      });

      const currentCount = usage?.requestCount ?? 0;

      if (currentCount >= limit) {
        return {
          allowed: false,
          remaining: 0,
          limit,
          resetsAt,
        };
      }

      const updatedUsage = await tx.dailyUsage.upsert({
        where: {
          userId_usageDate: {
            userId,
            usageDate,
          },
        },
        create: {
          userId,
          usageDate,
          requestCount: 1,
        },
        update: {
          requestCount: {
            increment: 1,
          },
        },
        select: {
          requestCount: true,
        },
      });

      return {
        allowed: true,
        remaining: limit - updatedUsage.requestCount,
        limit,
        resetsAt,
      };
    },
    {
      retryUniqueConflict: true,
    },
  );
}
