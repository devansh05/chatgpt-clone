import "server-only";

import { currentUser } from "@clerk/nextjs/server";

import { withPrisma } from "@/lib/db";
import type { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Creates or updates the authenticated Clerk user
 * in the application database.
 */
export async function onBoardUser(db?: PrismaClient) {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("Unauthorized!");
  }

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? null;

  const userData = {
    email,
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    imageUrl: clerkUser.imageUrl,
  };

  const upsertUser = async (client: PrismaClient) => {
    return client.user.upsert({
      where: {
        clerkId: clerkUser.id,
      },
      create: {
        clerkId: clerkUser.id,
        ...userData,
      },
      update: userData,
    });
  };

  return db ? upsertUser(db) : withPrisma(upsertUser);
}
