import { z } from "zod";

import { AI_LIMITS } from "@/features/ai/config/model";

const textPartSchema = z.object({
  type: z.literal("text"),
  text: z
    .string()
    .max(
      AI_LIMITS.MAX_INPUT_CHARACTERS,
      `Message cannot exceed ${AI_LIMITS.MAX_INPUT_CHARACTERS} characters`,
    )
    .trim()
    .min(1, "Message cannot be empty"),
});

const userMessageSchema = z.object({
  id: z.string().trim().min(1).max(128),
  role: z.literal("user"),
  parts: z.tuple([textPartSchema]),
});

export const chatRequestSchema = z.object({
  id: z.string().trim().min(1).max(128),
  message: userMessageSchema,
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
