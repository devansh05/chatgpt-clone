import "server-only";

import { BudgetPeriod, ReservationStatus } from "@/lib/generated/prisma/client";

import { runSerializableTransaction } from "@/lib/transaction";
import { calculateTokenCost } from "@/features/ai/utils/calculate-token-cost";
import {
  AI_MODEL_PRICING,
  type SupportedAIModel,
} from "@/features/ai/config/budget";

type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
};

function isSupportedModel(model: string): model is SupportedAIModel {
  return Object.prototype.hasOwnProperty.call(AI_MODEL_PRICING, model);
}

/**
 * Settles an existing reservation using reported token usage.
 */
export async function settleBudget(
  reservationId: string,
  usage: TokenUsage,
): Promise<void> {
  await runSerializableTransaction(async (tx) => {
    const reservation = await tx.budgetReservation.findUniqueOrThrow({
      where: {
        id: reservationId,
      },
    });

    // Prevent duplicate settlement.
    if (reservation.status === ReservationStatus.SETTLED) {
      return;
    }

    if (reservation.status !== ReservationStatus.RESERVED) {
      throw new Error("Reservation is not available for settlement.");
    }

    if (!isSupportedModel(reservation.model)) {
      throw new Error("Unsupported AI model.");
    }

    const actualCost = calculateTokenCost(reservation.model, usage);

    const dayStart = new Date(reservation.createdAt);
    dayStart.setUTCHours(0, 0, 0, 0);

    const monthStart = new Date(dayStart);
    monthStart.setUTCDate(1);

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
      const result = await tx.globalUsage.updateMany({
        where: {
          period,
          periodStart,
          reservedMicroUsd: {
            gte: reservation.reservedMicroUsd,
          },
        },
        data: {
          reservedMicroUsd: {
            decrement: reservation.reservedMicroUsd,
          },
          spentMicroUsd: {
            increment: actualCost,
          },
          inputTokens: {
            increment: BigInt(usage.inputTokens),
          },
          outputTokens: {
            increment: BigInt(usage.outputTokens),
          },
        },
      });

      if (result.count !== 1) {
        throw new Error("Invalid global budget state.");
      }
    }

    await tx.budgetReservation.update({
      where: {
        id: reservationId,
      },
      data: {
        actualMicroUsd: actualCost,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        status: ReservationStatus.SETTLED,
      },
    });
  });
}

/**
 * Releases a reservation when AI generation
 * has definitely not started.
 */
export async function releaseBudget(reservationId: string): Promise<void> {
  await runSerializableTransaction(async (tx) => {
    const reservation = await tx.budgetReservation.findUniqueOrThrow({
      where: {
        id: reservationId,
      },
    });

    if (reservation.status !== ReservationStatus.RESERVED) {
      return;
    }

    const dayStart = new Date(reservation.createdAt);
    dayStart.setUTCHours(0, 0, 0, 0);

    const monthStart = new Date(dayStart);
    monthStart.setUTCDate(1);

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
      const result = await tx.globalUsage.updateMany({
        where: {
          period,
          periodStart,
          requestCount: {
            gt: 0,
          },
          reservedMicroUsd: {
            gte: reservation.reservedMicroUsd,
          },
        },
        data: {
          requestCount: {
            decrement: 1,
          },
          reservedMicroUsd: {
            decrement: reservation.reservedMicroUsd,
          },
        },
      });

      if (result.count !== 1) {
        throw new Error("Invalid global budget state.");
      }
    }

    const dailyUsage = await tx.dailyUsage.updateMany({
      where: {
        userId: reservation.userId,
        usageDate: dayStart,
        requestCount: {
          gt: 0,
        },
      },
      data: {
        requestCount: {
          decrement: 1,
        },
      },
    });

    if (dailyUsage.count !== 1) {
      throw new Error("Invalid daily quota state.");
    }

    await tx.budgetReservation.update({
      where: {
        id: reservationId,
      },
      data: {
        status: ReservationStatus.RELEASED,
      },
    });
  });
}
