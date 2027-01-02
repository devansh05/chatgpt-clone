import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Creates a Prisma client backed by the PostgreSQL adapter.
 *
 * @throws {Error} When DATABASE_URL is not configured.
 */
function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaPg({
    connectionString: url,
  });

  return new PrismaClient({ adapter });
}

/**
 * Executes database operations using a shared development
 * client or a temporary client in other environments.
 *
 * Temporary clients are disconnected after the callback
 * completes, including when an operation throws an error.
 */
export async function withPrisma<T>(
  callback: (db: PrismaClient) => Promise<T>,
): Promise<T> {
  if (process.env.NODE_ENV === "development") {
    globalForPrisma.prisma ??= createPrismaClient();

    return callback(globalForPrisma.prisma);
  }

  const db = createPrismaClient();

  try {
    return await callback(db);
  } finally {
    await db.$disconnect();
  }
}
