import { and, desc, eq, isNull, lt } from "drizzle-orm";
import type { Db } from "@/db";
import { cards, jobRuns, questions, sourceItems, topics, type Topic } from "@/db/schema";
import { getOrCreateFeed, localDate, seenCardIds } from "@/lib/feed";
import { getSetting } from "@/lib/settings";
import { getTimezone } from "@/lib/env";
import { generateCard, type GenerateResult } from "./generate";
import { ADAPTERS } from "./sources";
import type { Candidate } from "./types";

/** Keep at least this many unread cards per enabled topic. */
export const BUFFER_PER_TOPIC = 3;
/** Hard cap on Claude calls' output per run (cost guard). */
export const MAX_CARDS_PER_RUN = 20;
/** A "running" job older than this is considered dead (crashed process). */
const STALE_AFTER_MS = 30 * 60_000;
const DEFAULT_MODEL = "claude-haiku-5-5";

export type Trigger = "cron" | "manual" | "startup" | "cli";
export type PipelineResult =
  | { started: false; reason: "already-running"; runId: number }
  | { started: true; runId: number; status: "ok" | "error"; cardsCreated: number; error?: string };

/** Atomically claim the pipeline lock by inserting a "running" row. */
function claimRun(db: Db, trigger: Trigger): { runId: number } | { busyWith: number } {
  return db.transaction(
    (tx) => {
      const now = Date.now();
      tx.update(jobRuns)
        .set({ status: "error", error: "stale: process died mid-run", finishedAt: new Date(now) })
        .where(and(eq(jobRuns.status, "running"), lt(jobRuns.startedAt, new Date(now - STALE_AFTER_MS))))
        .run();
      const running = tx
        .select({ id: jobRuns.id })
        .from(jobRuns)
        .where(and(eq(jobRuns.kind, "pipeline"), eq(jobRuns.status, "running")))
        .get();
      if (running) return { busyWith: running.id };
      const row = tx
        .insert(jobRuns)
        .values({ kind: "pipeline", trigger, status: "running", startedAt: new Date(now), log: [] })
        .returning({ id: jobRuns.id })
        .get();
      return { runId: row.id };
    },
    { behavior: "immediate" },
  );
}

export function latestRuns(db: Db, limit = 5) {
  return db.select().from(jobRuns).where(eq(jobRuns.kind, "pipeline")).orderBy(desc(jobRuns.id)).limit(limit).all();
}

/** Unread cards per topic in the current language. */
export function unreadByTopic(db: Db): Map<number, number> {
  const language = getSetting(db, "language");
  const seen = seenCardIds(db);
  const rows = db
    .select({ id: cards.id, topicId: cards.topicId })
    .from(cards)
    .where(eq(cards.language, language))
    .all();
  const counts = new Map<number, number>();
  for (const r of rows) {
    if (!seen.has(r.id)) counts.set(r.topicId, (counts.get(r.topicId) ?? 0) + 1);
  }
  return counts;
}

async function generateWithRetry(
  candidate: Candidate,
  opts: Parameters<typeof generateCard>[1],
): Promise<GenerateResult> {
  const first = await generateCard(candidate, opts);
  if (first.ok || !first.retryable) return first;
  return generateCard(candidate, opts); // retry once, then give up
}

/**
 * The content pipeline: fetch sources → dedupe → generate with Claude →
 * store card + questions → build the day's feed. Safe to call concurrently:
 * a second call returns `already-running`.
 */
export async function runPipeline(db: Db, trigger: Trigger): Promise<PipelineResult> {
  const claim = claimRun(db, trigger);
  if ("busyWith" in claim) return { started: false, reason: "already-running", runId: claim.busyWith };
  const { runId } = claim;

  const lines: string[] = [];
  const log = (line: string) => {
    console.log(`[pipeline #${runId}] ${line}`);
    lines.push(`${new Date().toISOString().slice(11, 19)} ${line}`);
    db.update(jobRuns).set({ log: lines }).where(eq(jobRuns.id, runId)).run();
  };

  let cardsCreated = 0;
  try {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
    const model = process.env.CLAUDE_MODEL || DEFAULT_MODEL;
    const language = getSetting(db, "language");
    log(`started (${trigger}), model ${model}, language ${language}`);

    const enabled = db.select().from(topics).where(eq(topics.enabled, true)).all();
    const unread = unreadByTopic(db);
    const plan = enabled
      .map((t) => ({ topic: t, need: Math.max(0, BUFFER_PER_TOPIC - (unread.get(t.id) ?? 0)) }))
      .filter((p) => p.need > 0)
      .sort((a, b) => b.need - a.need);

    if (plan.length === 0) log("every topic already has enough unread cards");

    for (const { topic, need } of plan) {
      const budget = MAX_CARDS_PER_RUN - cardsCreated;
      if (budget <= 0) {
        log(`stopping: reached ${MAX_CARDS_PER_RUN} cards for this run`);
        break;
      }
      cardsCreated += await fillTopic(db, topic, Math.min(need, budget), { model, language, log });
    }

    const date = localDate(getTimezone());
    const feed = getOrCreateFeed(db, date);
    log(`feed for ${date}: ${feed.cardIds.length} cards`);
    log(`done: ${cardsCreated} new cards`);

    db.update(jobRuns)
      .set({ status: "ok", finishedAt: new Date(), cardsCreated, log: lines })
      .where(eq(jobRuns.id, runId))
      .run();
    return { started: true, runId, status: "ok", cardsCreated };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log(`FAILED: ${message}`);
    console.error(`[pipeline #${runId}]`, err);
    db.update(jobRuns)
      .set({ status: "error", finishedAt: new Date(), cardsCreated, error: message, log: lines })
      .where(eq(jobRuns.id, runId))
      .run();
    return { started: true, runId, status: "error", cardsCreated, error: message };
  }
}

async function fillTopic(
  db: Db,
  topic: Topic,
  need: number,
  ctx: { model: string; language: string; log: (l: string) => void },
): Promise<number> {
  const { log } = ctx;
  // 1. Unused source items fetched earlier.
  const pool = db
    .select()
    .from(sourceItems)
    .where(and(eq(sourceItems.topicId, topic.id), isNull(sourceItems.usedAt)))
    .all();

  // 2. Fetch more candidates if the pool is thin (2× need: some will be unsuitable).
  const want = need * 2 - pool.length;
  if (want > 0) {
    const known = new Set(db.select({ url: sourceItems.url }).from(sourceItems).all().map((r) => r.url));
    for (const adapter of ADAPTERS.filter((a) => a.supports(topic))) {
      const stillWant = need * 2 - pool.length;
      if (stillWant <= 0) break;
      try {
        const found = await adapter.fetchCandidates(topic, stillWant, known);
        let added = 0;
        for (const c of found) {
          if (known.has(c.url)) continue; // dedupe by source URL
          known.add(c.url);
          const row = db
            .insert(sourceItems)
            .values({
              source: c.source,
              url: c.url,
              title: c.title,
              rawText: c.text,
              licence: c.licence,
              imageUrl: c.imageUrl,
              topicId: topic.id,
            })
            .onConflictDoNothing()
            .returning()
            .get();
          if (row) {
            pool.push(row);
            added++;
          }
        }
        log(`${topic.name}: ${adapter.id} gave ${added} new sources`);
      } catch (err) {
        log(`${topic.name}: ${adapter.id} failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 3. Generate until the topic has what it needs.
  let made = 0;
  for (const item of pool) {
    if (made >= need) break;
    const candidate: Candidate = {
      source: item.source,
      url: item.url,
      title: item.title,
      text: item.rawText,
      licence: item.licence,
      imageUrl: item.imageUrl ?? undefined,
    };
    const result = await generateWithRetry(candidate, {
      topic: topic.name,
      language: ctx.language,
      model: ctx.model,
    });
    if (!result.ok) {
      db.update(sourceItems)
        .set({ usedAt: new Date(), skipReason: result.reason })
        .where(eq(sourceItems.id, item.id))
        .run();
      log(`${topic.name}: skipped "${item.title}" (${result.reason})`);
      continue;
    }
    storeCard(db, item.id, topic.id, candidate, result.card, ctx.language);
    made++;
    log(`${topic.name}: + "${result.card.title}"`);
  }
  if (made < need) log(`${topic.name}: made ${made}/${need}`);
  return made;
}

function storeCard(
  db: Db,
  sourceItemId: number,
  topicId: number,
  candidate: Candidate,
  card: Extract<GenerateResult, { ok: true }>["card"],
  language: string,
) {
  db.transaction((tx) => {
    const row = tx
      .insert(cards)
      .values({
        sourceItemId,
        topicId,
        title: card.title,
        body: card.body,
        takeaway: card.takeaway,
        // Use the URL we fetched, not the model's echo of it.
        sourceUrl: candidate.url,
        licence: candidate.licence,
        imageUrl: candidate.imageUrl,
        language,
      })
      .returning({ id: cards.id })
      .get();
    tx.insert(questions)
      .values(
        card.questions.map((q) => ({
          cardId: row.id,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correct_index,
          explanation: q.explanation,
        })),
      )
      .run();
    tx.update(sourceItems).set({ usedAt: new Date() }).where(eq(sourceItems.id, sourceItemId)).run();
  });
}

