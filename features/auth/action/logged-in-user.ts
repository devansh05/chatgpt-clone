import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";

import { prisma } from "@/lib/db";
import { onBoardUser } from "@/features/auth/action/onboard";

export async function getLoggedInUser() {
  await auth.protect();

  return currentUser();
}

/**
 * Returns the authenticated database user.
 * Automatically onboards first-time users.
 */
export async function requireUser() {
  const { userId } = await auth.protect();

  const user = await prisma.user.findUnique({
    where: {
      clerkId: userId,
    },
  });

  return user ?? onBoardUser();
}
