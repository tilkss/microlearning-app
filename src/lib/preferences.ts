import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { cardFeedback, cards, favourites, topics } from "@/db/schema";

/** Each "More like this" multiplies the topic weight by this; "Less" divides. */
export const FEEDBACK_FACTOR = 1.25;
export const MIN_WEIGHT = 0.2;
export const MAX_WEIGHT = 5;

const clampWeight = (w: number) => Math.round(Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, w)) * 100) / 100;

/**
 * Sets the vote for a card (+1 more, -1 less, 0 none) and nudges its topic's
 * weight by the change, so switching from "more" to "less" undoes the first
 * nudge too. Idempotent: re-sending the same value changes nothing.
 */
export function setCardFeedback(db: Db, cardId: number, value: -1 | 0 | 1) {
  db.transaction((tx) => {
    const card = tx.select({ topicId: cards.topicId }).from(cards).where(eq(cards.id, cardId)).get();
    if (!card) throw new Error(`Unknown card ${cardId}`);
    const previous = tx.select().from(cardFeedback).where(eq(cardFeedback.cardId, cardId)).get()?.value ?? 0;
    if (previous === value) return;

    const topic = tx.select().from(topics).where(eq(topics.id, card.topicId)).get()!;
    tx.update(topics)
      .set({ weight: clampWeight(topic.weight * FEEDBACK_FACTOR ** (value - previous)) })
      .where(eq(topics.id, topic.id))
      .run();

    if (value === 0) {
      tx.delete(cardFeedback).where(eq(cardFeedback.cardId, cardId)).run();
    } else {
      tx.insert(cardFeedback)
        .values({ cardId, value, updatedAt: new Date() })
        .onConflictDoUpdate({ target: cardFeedback.cardId, set: { value, updatedAt: new Date() } })
        .run();
    }
  });
}

export function setFavourite(db: Db, cardId: number, saved: boolean) {
  if (!db.select({ id: cards.id }).from(cards).where(eq(cards.id, cardId)).get()) {
    throw new Error(`Unknown card ${cardId}`);
  }
  if (saved) {
    db.insert(favourites).values({ cardId, savedAt: new Date() }).onConflictDoNothing().run();
  } else {
    db.delete(favourites).where(eq(favourites.cardId, cardId)).run();
  }
}

export function listFavourites(db: Db) {
  return db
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
    .from(favourites)
    .innerJoin(cards, eq(cards.id, favourites.cardId))
    .innerJoin(topics, eq(topics.id, cards.topicId))
    .leftJoin(cardFeedback, eq(cardFeedback.cardId, cards.id))
    .orderBy(desc(favourites.savedAt))
    .all();
}
