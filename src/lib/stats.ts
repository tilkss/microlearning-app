import { asc, count, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { cards, dailyFeeds, favourites, questions, reviewLog, topics } from "@/db/schema";
import { localDate } from "@/lib/dates";
import { dueCount } from "@/lib/srs";

/** Shift a YYYY-MM-DD string by whole days (calendar math in UTC, no DST issues). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Streaks count days whose feed was finished. Today not being finished yet
 * doesn't break the current streak; it just isn't counted until it is.
 */
export function streaks(completedDates: Set<string>, today: string) {
  let current = 0;
  let day = completedDates.has(today) ? today : addDays(today, -1);
  while (completedDates.has(day)) {
    current++;
    day = addDays(day, -1);
  }
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of [...completedDates].sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest };
}

export type DayStatus = "done" | "partial" | "none";

export function getStats(db: Db, timeZone: string) {
  const today = localDate(timeZone);
  const feeds = db.select().from(dailyFeeds).orderBy(asc(dailyFeeds.date)).all();
  const completed = new Set(feeds.filter((f) => f.completedAt).map((f) => f.date));

  // Cards with at least one answered question, per feed day.
  const answeredCards = db
    .selectDistinct({ feedDate: reviewLog.feedDate, cardId: questions.cardId })
    .from(reviewLog)
    .innerJoin(questions, eq(questions.id, reviewLog.questionId))
    .where(isNotNull(reviewLog.feedDate))
    .all();
  const answeredByDay = new Map<string, Set<number>>();
  for (const r of answeredCards) {
    const set = answeredByDay.get(r.feedDate!) ?? new Set<number>();
    set.add(r.cardId);
    answeredByDay.set(r.feedDate!, set);
  }

  // A card is "read" if its feed was finished, or one of its questions was answered.
  let cardsRead = 0;
  for (const f of feeds) {
    if (f.completedAt) cardsRead += f.cardIds.length;
    else cardsRead += f.cardIds.filter((id) => answeredByDay.get(f.date)?.has(id)).length;
  }

  const totals = db
    .select({
      answered: count(),
      correct: sql<number>`coalesce(sum(${reviewLog.correct}), 0)`,
    })
    .from(reviewLog)
    .get() ?? { answered: 0, correct: 0 };

  const byTopic = db
    .select({
      topic: topics.name,
      answered: count(reviewLog.id),
      correct: sql<number>`coalesce(sum(${reviewLog.correct}), 0)`,
    })
    .from(topics)
    .leftJoin(cards, eq(cards.topicId, topics.id))
    .leftJoin(questions, eq(questions.cardId, cards.id))
    .leftJoin(reviewLog, eq(reviewLog.questionId, questions.id))
    .groupBy(topics.id)
    .orderBy(asc(topics.id))
    .all()
    .map((t) => ({ ...t, accuracy: t.answered ? t.correct / t.answered : null }));

  const feedByDate = new Map(feeds.map((f) => [f.date, f]));
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const date = addDays(today, i - 29);
    const f = feedByDate.get(date);
    const status: DayStatus = f?.completedAt ? "done" : f && (f.position > 0 || answeredByDay.has(date)) ? "partial" : "none";
    return { date, status };
  });

  return {
    today,
    streak: streaks(completed, today),
    daysCompleted: completed.size,
    cardsRead,
    answered: totals.answered,
    correct: Number(totals.correct),
    accuracy: totals.answered ? Number(totals.correct) / totals.answered : null,
    byTopic: byTopic.map((t) => ({ ...t, correct: Number(t.correct) })),
    last30,
    dueNow: dueCount(db),
    saved: db.select({ n: count() }).from(favourites).get()?.n ?? 0,
  };
}

export type Stats = ReturnType<typeof getStats>;
