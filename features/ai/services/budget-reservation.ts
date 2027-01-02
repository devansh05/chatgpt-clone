import "server-only";

import { AI_LIMITS } from "@/features/ai/config/limits";
import {
    AI_BUDGET,
    type SupportedAIModel,
} from "@/features/ai/config/budget";
import { runSerializableTransaction } from "@/lib/transaction";
import { BudgetPeriod } from "@/lib/generated/prisma/client";

type BudgetReservationResult =
    | {
          allowed: true;
          reservationId: string;
          remaining: number;
      }
    | {
          allowed: false;
          reason:
              | "DAILY_QUOTA_EXCEEDED"
              | "DAILY_BUDGET_EXCEEDED"
              | "MONTHLY_BUDGET_EXCEEDED"
              | "DUPLICATE_REQUEST";
          resetsAt?: Date;
      };

type ReserveBudgetParams = {
    userId: string;
    requestId: string;
    model: SupportedAIModel;
};

export async function reserveBudget({
    userId,
    requestId,
    model,
}: ReserveBudgetParams): Promise<BudgetReservationResult> {
    const userLimit = AI_LIMITS.DAILY_QUOTA.AUTHENTICATED_USER;

    const reservationAmount = BigInt(
        AI_BUDGET.MAX_RESERVATION_MICRO_USD
    );

    const dailyLimit = BigInt(
        AI_BUDGET.DAILY_LIMIT_MICRO_USD
    );

    const monthlyLimit = BigInt(
        AI_BUDGET.MONTHLY_LIMIT_MICRO_USD
    );

    return runSerializableTransaction<BudgetReservationResult>(
        async (tx) => {
            const now = new Date();

            const dayStart = new Date(now);
            dayStart.setUTCHours(0, 0, 0, 0);

            const monthStart = new Date(dayStart);
            monthStart.setUTCDate(1);

            const nextDay = new Date(dayStart);
            nextDay.setUTCDate(nextDay.getUTCDate() + 1);

            const nextMonth = new Date(monthStart);
            nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);

            // 1. Prevent duplicate reservations.
            const existingReservation =
                await tx.budgetReservation.findUnique({
                    where: {
                        userId_requestId: {
                            userId,
                            requestId,
                        },
                    },
                    select: {
                        id: true,
                    },
                });

            if (existingReservation) {
                return {
                    allowed: false,
                    reason: "DUPLICATE_REQUEST",
                };
            }

            // 2. Check the user's daily quota.
            const dailyUsage = await tx.dailyUsage.findUnique({
                where: {
                    userId_usageDate: {
                        userId,
                        usageDate: dayStart,
                    },
                },
                select: {
                    requestCount: true,
                },
            });

            const currentCount = dailyUsage?.requestCount ?? 0;

            if (currentCount >= userLimit) {
                return {
                    allowed: false,
                    reason: "DAILY_QUOTA_EXCEEDED",
                    resetsAt: nextDay,
                };
            }

            // 3. Load daily and monthly application usage.
            const globalUsage = await tx.globalUsage.findMany({
                where: {
                    OR: [
                        {
                            period: BudgetPeriod.DAILY,
                            periodStart: dayStart,
                        },
                        {
                            period: BudgetPeriod.MONTHLY,
                            periodStart: monthStart,
                        },
                    ],
                },
                select: {
                    period: true,
                    spentMicroUsd: true,
                    reservedMicroUsd: true,
                },
            });

            const dailyBudget = globalUsage.find(
                (usage) => usage.period === BudgetPeriod.DAILY
            );

            const monthlyBudget = globalUsage.find(
                (usage) => usage.period === BudgetPeriod.MONTHLY
            );

            // 4. Check daily application budget.
            const dailyConsumed =
                (dailyBudget?.spentMicroUsd ?? BigInt(0)) +
                (dailyBudget?.reservedMicroUsd ?? BigInt(0));

            if (dailyConsumed + reservationAmount > dailyLimit) {
                return {
                    allowed: false,
                    reason: "DAILY_BUDGET_EXCEEDED",
                    resetsAt: nextDay,
                };
            }

            // 5. Check monthly application budget.
            const monthlyConsumed =
                (monthlyBudget?.spentMicroUsd ?? BigInt(0)) +
                (monthlyBudget?.reservedMicroUsd ?? BigInt(0));

            if (monthlyConsumed + reservationAmount > monthlyLimit) {
                return {
                    allowed: false,
                    reason: "MONTHLY_BUDGET_EXCEEDED",
                    resetsAt: nextMonth,
                };
            }

            // 6. Consume the user's daily quota.
            await tx.dailyUsage.upsert({
                where: {
                    userId_usageDate: {
                        userId,
                        usageDate: dayStart,
                    },
                },
                create: {
                    userId,
                    usageDate: dayStart,
                    requestCount: 1,
                },
                update: {
                    requestCount: {
                        increment: 1,
                    },
                },
            });

            // 7. Reserve both daily and monthly budgets.
            const periods = [
                {
                    period: BudgetPeriod.DAILY,
                    periodStart: dayStart,
                },
                {
                    period: BudgetPeriod.MONTHLY,
                    periodStart: monthStart,
                },
            ];

            for (const { period, periodStart } of periods) {
                await tx.globalUsage.upsert({
                    where: {
                        period_periodStart: {
                            period,
                            periodStart,
                        },
                    },
                    create: {
                        period,
                        periodStart,
                        requestCount: 1,
                        reservedMicroUsd: reservationAmount,
                    },
                    update: {
                        requestCount: {
                            increment: 1,
                        },
                        reservedMicroUsd: {
                            increment: reservationAmount,
                        },
                    },
                });
            }

            // 8. Create an individual reservation record.
            const reservation = await tx.budgetReservation.create({
                data: {
                    userId,
                    requestId,
                    model,
                    reservedMicroUsd: reservationAmount,
                    createdAt: now,
                },
                select: {
                    id: true,
                },
            });

            return {
                allowed: true,
                reservationId: reservation.id,
                remaining: userLimit - currentCount - 1,
            };
        },
        {
            retryUniqueConflict: true,
        }
    );
}