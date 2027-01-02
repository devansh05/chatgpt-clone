import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";

import { onBoardUser } from "@/features/auth/action/onboard";
import { withPrisma } from "@/lib/db";
import type { PrismaClient } from "@/lib/generated/prisma/client";

export async function getLoggedInUser() {
  await auth.protect();

  return currentUser();
}

/**
 * Returns the authenticated database user.
 * Automatically onboards first-time users.
 * Reuses the supplied Prisma client when available.
 */
export async function requireUser(db?: PrismaClient) {
  const { userId } = await auth.protect();

  const findOrCreateUser = async (client: PrismaClient) => {
    const user = await client.user.findUnique({
      where: {
        clerkId: userId,
      },
    });

    return user ?? onBoardUser(client);
  };

  return db ? findOrCreateUser(db) : withPrisma(findOrCreateUser);
}
