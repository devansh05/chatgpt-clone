import "server-only";

import { isTextUIPart, type UIMessage } from "ai";

import { withPrisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

/** Extracts plain text by joining all text parts. */
function getMessageText(message: UIMessage) {
    return message.parts
        .filter(isTextUIPart)
        .map((part) => part.text)
        .join("");
}

/**
 * Converts stored message parts into AI SDK UIMessage parts.
 * Falls back to plain text when structured parts are unavailable.
 */
function toUIMessageParts(
    parts: Prisma.JsonValue | null,
    content: string,
): UIMessage["parts"] {
    const stored = parts as UIMessage["parts"] | null;

    if (Array.isArray(stored) && stored.length > 0) {
        return stored;
    }

    return [{ type: "text", text: content }];
}

/** Loads messages belonging to the authenticated user's conversation. */
export async function loadChatMessages(
    conversationId: string,
    userId: string,
): Promise<UIMessage[]> {
    return withPrisma(async (db) => {
        const rows = await db.message.findMany({
            where: {
                conversationId,
                conversation: {
                    userId,
                },
            },
            orderBy: {
                createdAt: "asc",
            },
        });

        return rows.map((row) => ({
            id: row.id,
            role: row.role === "ASSISTANT" ? "assistant" : "user",
            parts: toUIMessageParts(row.parts, row.content),
        }));
    });
}

type SaveChatMessagesOptions = {
    updateTitle?: boolean;
};

/**
 * Persists chat messages and updates conversation metadata.
 * Automatically titles new conversations when enabled.
 */
export async function saveChatMessages(
    conversationId: string,
    userId: string,
    messages: UIMessage[],
    options: SaveChatMessagesOptions = {},
) {
    const { updateTitle = true } = options;

    await withPrisma(async (db) => {
        // Verify conversation ownership before writing messages.
        const conversation = await db.conversation.findUniqueOrThrow({
            where: {
                id: conversationId,
                userId,
            },
            select: {
                title: true,
            },
        });

        for (const message of messages) {
            if (message.role === "system") continue;

            const content = getMessageText(message);

            const role =
                message.role === "assistant" ? "ASSISTANT" : "USER";

            await db.message.upsert({
                where: {
                    id: message.id,
                    conversationId,
                },
                create: {
                    id: message.id,
                    conversationId,
                    role,
                    status: "COMPLETE",
                    content,
                    parts: message.parts as Prisma.InputJsonValue,
                },
                update: {
                    content,
                    parts: message.parts as Prisma.InputJsonValue,
                    status: "COMPLETE",
                },
            });
        }

        const firstUser = messages.find(
            (message) => message.role === "user",
        );

        const firstUserText = firstUser
            ? getMessageText(firstUser).trim()
            : "";

        await db.conversation.update({
            where: {
                id: conversationId,
                userId,
            },
            data: {
                lastMessageAt: new Date(),
                title:
                    updateTitle &&
                    conversation.title === "New Chat" &&
                    firstUserText
                        ? firstUserText.slice(0, 48)
                        : conversation.title,
            },
        });
    });
}