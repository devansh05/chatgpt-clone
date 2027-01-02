"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/action/logged-in-user";
import { withPrisma } from "@/lib/db";
import type { PrismaClient } from "@/lib/generated/prisma/client";

/** Shape of a conversation row returned in the sidebar list. */
export type ConversationListItem = {
  id: string;
  title: string;
  isPinned: boolean;
  isArchived: boolean;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type UserType = {
  id: string;
  clerkId: string;
  email: string;
  firstName: string;
  lastName: string;
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
};

/** Creates a conversation for the authenticated user. */
async function createConversations(title: string = "New Chat") {
  return withPrisma(async (db) => {
    const loggedInUser = await requireUser(db);

    return db.conversation.create({
      data: {
        title: title.trim() || "New Chat",
        userId: loggedInUser.id,
      },
    });
  });
}

/** Lists active conversations for the authenticated user. */
async function listAllConversations() {
  return withPrisma(async (db) => {
    const loggedInUser = await requireUser(db);

    return db.conversation.findMany({
      where: {
        userId: loggedInUser.id,
        isArchived: false,
      },
      orderBy: [{ isPinned: "desc" }, { lastMessageAt: "desc" }],
      select: {
        id: true,
        title: true,
        isPinned: true,
        isArchived: true,
        lastMessageAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });
}

/** Updates a conversation owned by the authenticated user. */
async function updateConversations(
  conversationId: string,
  data: {
    title?: string;
    isPinned?: boolean;
    isArchived?: boolean;
  },
) {
  await withPrisma(async (db) => {
    const loggedInUser = await requireUser(db);

    await assertOwnConversation(db, conversationId, loggedInUser.id);

    await db.conversation.update({
      where: {
        id: conversationId,
        userId: loggedInUser.id,
      },
      data: {
        ...(data.title !== undefined
          ? { title: data.title.trim() || "New Chat" }
          : {}),
        ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
        ...(data.isArchived !== undefined
          ? { isArchived: data.isArchived }
          : {}),
      },
    });
  });
}

/** Deletes a conversation owned by the authenticated user. */
async function deleteConversations(conversationId: string) {
  await withPrisma(async (db) => {
    const loggedInUser = await requireUser(db);

    await assertOwnConversation(db, conversationId, loggedInUser.id);

    await db.conversation.delete({
      where: {
        id: conversationId,
        userId: loggedInUser.id,
      },
    });
  });

  revalidatePath("/");
}

/** Retrieves a conversation owned by the authenticated user. */
async function getUserConversations(conversationId: string) {
  return withPrisma(async (db) => {
    const loggedInUser = await requireUser(db);

    return assertOwnConversation(db, conversationId, loggedInUser.id);
  });
}

/** Verifies conversation ownership before allowing access. */
async function assertOwnConversation(
  db: PrismaClient,
  conversationId: string,
  userId: string,
) {
  const conversationFound = await db.conversation.findFirst({
    where: {
      id: conversationId,
      userId,
    },
  });

  if (!conversationFound) {
    throw new Error("Conversation not found");
  }

  return conversationFound;
}

export {
  listAllConversations,
  createConversations,
  updateConversations,
  deleteConversations,
  getUserConversations,
};
