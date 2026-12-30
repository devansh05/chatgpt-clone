import "server-only";

import { z } from "zod";

const MODERATION_ENDPOINT = "https://api.openai.com/v1/moderations";

const MODERATION_MODEL = "omni-moderation-latest";

const moderationResponseSchema = z.object({
  results: z
    .array(
      z.object({
        flagged: z.boolean(),
      }),
    )
    .nonempty(),
});

export async function moderateMessage(content: string): Promise<boolean> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OpenAI API key is missing.");
  }

  const response = await fetch(MODERATION_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODERATION_MODEL,
      input: content,
    }),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Moderation request failed: ${response.status}`);
  }

  const data = moderationResponseSchema.parse(await response.json());

  return data.results.some((result) => result.flagged);
}
