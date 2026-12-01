"use server";

import { after } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { jobRuns, topics } from "@/db/schema";
import { setSetting } from "@/lib/settings";
import { MAX_WEIGHT, MIN_WEIGHT } from "@/lib/preferences";
import { LANGUAGES } from "@/lib/languages";
import { runPipeline } from "@/pipeline/run";
import { requireAuth } from "@/lib/session";

export type GenerateNowState = { message?: string; error?: string };

/** Starts the content pipeline in the background; the page polls job_runs for progress. */
export async function generateNow(): Promise<GenerateNowState> {
  await requireAuth();
  const db = getDb();
  const running = db.select({ id: jobRuns.id }).from(jobRuns).where(eq(jobRuns.status, "running")).get();
  if (running) return { message: "A run is already in progress." };
  if (!process.env.ANTHROPIC_API_KEY) {
    return { error: "ANTHROPIC_API_KEY isn't set. Add it to .env and restart." };
  }

  after(async () => {
    const result = await runPipeline(getDb(), "manual");
    console.log("[generate-now]", JSON.stringify(result));
  });
  return { message: "Started. This usually takes a minute or two." };
}

const TopicUpdate = z.object({
  id: z.number().int().positive(),
  enabled: z.boolean().optional(),
  weight: z.number().min(MIN_WEIGHT).max(MAX_WEIGHT).optional(),
});

export async function updateTopic(input: z.input<typeof TopicUpdate>): Promise<{ error?: string }> {
  await requireAuth();
  const data = TopicUpdate.parse(input);
  const db = getDb();
  if (data.enabled === false) {
    const others = db
      .select({ id: topics.id })
      .from(topics)
      .where(and(eq(topics.enabled, true), ne(topics.id, data.id)))
      .all();
    if (others.length === 0) return { error: "Keep at least one topic enabled." };
  }
  const set: { enabled?: boolean; weight?: number } = {};
  if (data.enabled !== undefined) set.enabled = data.enabled;
  if (data.weight !== undefined) set.weight = Math.round(data.weight * 100) / 100;
  if (Object.keys(set).length) db.update(topics).set(set).where(eq(topics.id, data.id)).run();
  revalidatePath("/settings");
  return {};
}

const FeedSettings = z.object({
  cards_per_day: z.number().int().min(1).max(10),
  max_reviews_per_day: z.number().int().min(0).max(50),
  language: z.enum(LANGUAGES.map((l) => l.code) as [string, ...string[]]),
});

/** Takes effect from the next feed that gets built (tomorrow, or after a reset). */
export async function updateFeedSettings(input: z.input<typeof FeedSettings>) {
  await requireAuth();
  const data = FeedSettings.parse(input);
  const db = getDb();
  setSetting(db, "cards_per_day", data.cards_per_day);
  setSetting(db, "max_reviews_per_day", data.max_reviews_per_day);
  setSetting(db, "language", data.language);
  revalidatePath("/settings");
}
