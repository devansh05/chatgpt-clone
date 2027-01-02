import "server-only";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";

const MAX_TRANSACTION_RETRIES = 3;
const BASE_DELAY_MS = 50;

type TransactionOptions = {
  retryUniqueConflict?: boolean;
};

export async function runSerializableTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  options: TransactionOptions = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const isRetryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" ||
          (options.retryUniqueConflict && error.code === "P2002"));

      if (!isRetryable || attempt >= MAX_TRANSACTION_RETRIES) {
        throw error;
      }

      const delay =
        BASE_DELAY_MS * 2 ** attempt + Math.random() * BASE_DELAY_MS;

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
