import "server-only";

import { Prisma } from "@/lib/generated/prisma/client";
import { withPrisma } from "@/lib/db";

const MAX_TRANSACTION_RETRIES = 3;
const BASE_DELAY_MS = 50;

type TransactionOptions = {
  retryUniqueConflict?: boolean;
};

/**
 * Executes a serializable transaction with automatic retries
 * for supported database conflicts.
 */
export async function runSerializableTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  options: TransactionOptions = {},
): Promise<T> {
  return withPrisma(async (db) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await db.$transaction(operation, {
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
  });
}
