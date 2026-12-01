import { and, asc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { cardFeedback, cards, dailyFeeds, favourites, topics, type DailyFeed } from "@/db/schema";
import { getSetting } from "@/lib/settings";
import { getTimezone } from "@/lib/env";
import { dueQuestionIds } from "@/lib/srs";
import { endOfLocalDay } from "@/lib/dates";

export { localDate, endOfLocalDay } from "@/lib/dates";

export function feedLength(feed: Pick<DailyFeed, "cardIds" | "reviewQuestionIds">) {
  return feed.cardIds.length + feed.reviewQuestionIds.length;
}

/** Card ids that have already appeared in any daily feed. */
export function seenCardIds(db: Db): Set<number> {
  const rows = db.select({ cardIds: dailyFeeds.cardIds }).from(dailyFeeds).all();
  return new Set(rows.flatMap((r) => r.cardIds));
}

/** Weighted random sample without replacement. */
export function weightedSample<T>(
  items: T[],
  weight: (item: T) => number,
  n: number,
  rng: () => number = Math.random,
): T[] {
  const pool = items.filter((i) => weight(i) > 0);
  const picked: T[] = [];
  while (picked.length < n && pool.length > 0) {
    const total = pool.reduce((sum, i) => sum + weight(i), 0);
    let r = rng() * total;
    let idx = 0;
    for (; idx < pool.length - 1; idx++) {
      r -= weight(pool[idx]);
      if (r <= 0) break;
    }
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

/**
 * Picks unseen cards for a new feed: topics are drawn at random by weight
 * (one card per topic, oldest unseen card first). If there aren't enough
 * topics with unseen cards, the remaining slots are filled from topics
 * already picked so the feed still reaches `cards_per_day` when possible.
 */
export function pickCardsForFeed(db: Db, rng: () => number = Math.random): number[] {
  const perDay = getSetting(db, "cards_per_day");
  const language = getSetting(db, "language");
  const seen = seenCardIds(db);

  const enabledTopics = db.select().from(topics).where(eq(topics.enabled, true)).all();
  if (enabledTopics.length === 0) return [];

  const candidates = db
    .select({ id: cards.id, topicId: cards.topicId })
    .from(cards)
    .where(
      and(
        eq(cards.language, language),
        inArray(
          cards.topicId,
          enabledTopics.map((t) => t.id),
        ),
      ),
    )
    .orderBy(asc(cards.createdAt), asc(cards.id))
    .all()
    .filter((c) => !seen.has(c.id));

  const queues = new Map<number, number[]>();
  for (const c of candidates) {
    const q = queues.get(c.topicId) ?? [];
    q.push(c.id);
    queues.set(c.topicId, q);
  }

  const available = enabledTopics.filter((t) => queues.has(t.id));
  const chosenTopics = weightedSample(available, (t) => t.weight, perDay, rng);
  const picked = chosenTopics.map((t) => queues.get(t.id)!.shift()!);

  // Fallback: not enough distinct topics — top up from whatever is left, by weight.
  while (picked.length < perDay) {
    const left = available.filter((t) => (queues.get(t.id)?.length ?? 0) > 0);
    if (left.length === 0) break;
    const [t] = weightedSample(left, (x) => x.weight, 1, rng);
    picked.push(queues.get(t.id)!.shift()!);
  }
  return picked;
}

/** Returns the feed row for `date`, creating it on first access. */
export function getOrCreateFeed(db: Db, date: string, now = new Date()): DailyFeed {
  const existing = db.select().from(dailyFeeds).where(eq(dailyFeeds.date, date)).get();
  if (existing) return existing;

  const cardIds = pickCardsForFeed(db);
  // Reviews: anything due before the day ends, oldest first, capped.
  const reviewQuestionIds = dueQuestionIds(
    db,
    endOfLocalDay(getTimezone(), now),
    getSetting(db, "max_reviews_per_day"),
    cardIds,
  );
  // onConflictDoNothing: the worker may have built it concurrently.
  db.insert(dailyFeeds)
    .values({ date, cardIds, reviewQuestionIds })
    .onConflictDoNothing()
    .run();
  return db.select().from(dailyFeeds).where(eq(dailyFeeds.date, date)).get()!;
}

export type FeedCard = {
  id: number;
  title: string;
  body: string;
  takeaway: string;
  sourceUrl: string;
  licence: string;
  imageUrl: string | null;
  topic: string;
  favourite: boolean;
  /** +1 "more like this", -1 "less like this", 0 none. */
  feedback: number;
};

/** Loads cards in the order given by `ids`. */
export function loadFeedCards(db: Db, ids: number[]): FeedCard[] {
  if (ids.length === 0) return [];
  const rows = db
    .select({
      id: cards.id,
      title: cards.title,
      body: cards.body,
      takeaway: cards.takeaway,
      sourceUrl: cards.sourceUrl,
      licence: cards.licence,
      imageUrl: cards.imageUrl,
      topic: topics.name,
      savedAt: favourites.savedAt,
      feedback: cardFeedback.value,
    })
    .from(cards)
    .innerJoin(topics, eq(cards.topicId, topics.id))
    .leftJoin(favourites, eq(favourites.cardId, cards.id))
    .leftJoin(cardFeedback, eq(cardFeedback.cardId, cards.id))
    .where(inArray(cards.id, ids))
    .all();
  const byId = new Map(
    rows.map(({ savedAt, feedback, ...r }) => [r.id, { ...r, favourite: savedAt !== null, feedback: feedback ?? 0 }]),
  );
  return ids.map((id) => byId.get(id)).filter((c): c is FeedCard => !!c);
}

/**
 * Records progress: `stepsDone` (card views + answers, monotonic) and, when the
 * client reaches the end of the feed, completion.
 */
export function recordProgress(db: Db, date: string, stepsDone: number, completed: boolean) {
  const feed = db.select().from(dailyFeeds).where(eq(dailyFeeds.date, date)).get();
  if (!feed) return;
  db.update(dailyFeeds)
    .set({
      position: Math.max(feed.position, stepsDone),
      completedAt: feed.completedAt ?? (completed ? new Date() : null),
    })
    .where(eq(dailyFeeds.date, date))
    .run();
}

