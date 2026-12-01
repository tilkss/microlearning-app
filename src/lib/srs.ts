import { and, asc, count, eq, inArray, lte, notInArray } from "drizzle-orm";
import { DefaultScheduler, Rating } from "ts-fsrs";
import type { Db } from "@/db";
import { cards, questions, reviewLog, reviews, topics } from "@/db/schema";
import { startOfNextLocalDay } from "@/lib/dates";
import { getTimezone } from "@/lib/env";

/**
 * Spaced repetition with ts-fsrs (FSRS-7). Every answered question gets an
 * FSRS card: correct = Good, wrong = Again. Short-term learning steps are off,
 * so intervals are whole days. That fits a once-a-day feed: a miss comes back
 * the next day.
 */
type Scheduler = Awaited<ReturnType<typeof DefaultScheduler<"FSRS-7">>>;
type FsrsCard = ReturnType<Scheduler["newCard"]>;

let schedulerPromise: Promise<Scheduler> | undefined;
export function getScheduler() {
  schedulerPromise ??= DefaultScheduler<"FSRS-7">({
    version: "FSRS-7",
    desiredRetention: 0.9,
    enableShortTerm: false,
    enableFuzz: true,
    maximumInterval: 365,
  });
  return schedulerPromise;
}

const reviveDates = (_key: string, value: unknown) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) ? new Date(value) : value;

function restoreCard(json: Record<string, unknown>): FsrsCard {
  return JSON.parse(JSON.stringify(json), reviveDates) as FsrsCard;
}

export type AnswerInput = {
  questionId: number;
  selectedIndex: number;
  clientId: string;
  feedDate?: string;
  answeredAt?: Date;
};

export type AnswerResult = {
  correct: boolean;
  correctIndex: number;
  nextDue: Date;
  duplicate: boolean;
};

/**
 * Records an answer and reschedules the question. Idempotent on `clientId`,
 * so the offline queue (Phase 4) can safely resend.
 */
export async function recordAnswer(db: Db, input: AnswerInput): Promise<AnswerResult> {
  const question = db.select().from(questions).where(eq(questions.id, input.questionId)).get();
  if (!question) throw new Error(`Unknown question ${input.questionId}`);
  const correct = input.selectedIndex === question.correctIndex;

  const existing = db.select().from(reviewLog).where(eq(reviewLog.clientId, input.clientId)).get();
  if (existing) {
    const r = db.select({ due: reviews.due }).from(reviews).where(eq(reviews.questionId, input.questionId)).get();
    return { correct: existing.correct, correctIndex: question.correctIndex, nextDue: r?.due ?? new Date(), duplicate: true };
  }

  const scheduler = await getScheduler();
  const now = new Date();
  // Offline answers carry their own time; never trust one from the future or very old.
  const at =
    input.answeredAt && input.answeredAt <= now && now.getTime() - input.answeredAt.getTime() < 14 * 86_400_000
      ? input.answeredAt
      : now;

  const row = db.select().from(reviews).where(eq(reviews.questionId, input.questionId)).get();
  const card: FsrsCard = row ? restoreCard(row.fsrsCard) : scheduler.newCard({ now: at });
  const grade = correct ? Rating.Good : Rating.Again;
  const { card: next } = scheduler.review({ card, grade, now: at });

  // Never due again the same day: you just saw the explanation. Misses land in tomorrow's feed.
  const floor = startOfNextLocalDay(getTimezone(), at);
  const due = next.dueAt < floor ? floor : next.dueAt;

  const values = {
    due,
    stability: next.stability,
    difficulty: next.difficulty,
    reps: next.reps,
    lapses: next.lapses,
    state: next.state,
    scheduledDays: next.scheduledDays,
    learningSteps: next.learningStep,
    lastReview: next.lastReviewAt ?? at,
    fsrsCard: JSON.parse(JSON.stringify(next)) as Record<string, unknown>,
  };

  db.transaction((tx) => {
    tx.insert(reviewLog)
      .values({
        questionId: input.questionId,
        rating: grade,
        correct,
        selectedIndex: input.selectedIndex,
        reviewedAt: at,
        clientId: input.clientId,
        feedDate: input.feedDate ?? null,
      })
      .run();
    tx.insert(reviews)
      .values({ questionId: input.questionId, ...values })
      .onConflictDoUpdate({ target: reviews.questionId, set: values })
      .run();
  });

  return { correct, correctIndex: question.correctIndex, nextDue: due, duplicate: false };
}

/** Question ids due by `until`, oldest first. */
export function dueQuestionIds(db: Db, until: Date, limit: number, excludeCardIds: number[] = []): number[] {
  const rows = db
    .select({ id: reviews.questionId })
    .from(reviews)
    .innerJoin(questions, eq(questions.id, reviews.questionId))
    .where(
      and(
        lte(reviews.due, until),
        excludeCardIds.length ? notInArray(questions.cardId, excludeCardIds) : undefined,
      ),
    )
    .orderBy(asc(reviews.due))
    .limit(limit)
    .all();
  return rows.map((r) => r.id);
}

export function dueCount(db: Db, until = new Date()): number {
  return db.select({ n: count() }).from(reviews).where(lte(reviews.due, until)).get()?.n ?? 0;
}

export function nextDueAt(db: Db): Date | null {
  return db.select({ due: reviews.due }).from(reviews).orderBy(asc(reviews.due)).limit(1).get()?.due ?? null;
}

export type QuizQuestion = {
  id: number;
  cardId: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type ReviewItem = QuizQuestion & {
  card: { id: number; title: string; body: string; takeaway: string; topic: string };
  due: Date | null;
};

export function questionsForCards(db: Db, cardIds: number[]): Map<number, QuizQuestion[]> {
  const map = new Map<number, QuizQuestion[]>();
  if (cardIds.length === 0) return map;
  const rows = db
    .select()
    .from(questions)
    .where(inArray(questions.cardId, cardIds))
    .orderBy(asc(questions.id))
    .all();
  for (const q of rows) {
    const list = map.get(q.cardId) ?? [];
    list.push({
      id: q.id,
      cardId: q.cardId,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    });
    map.set(q.cardId, list);
  }
  return map;
}

/** Questions with their card context, in the order of `ids`. */
export function loadReviewItems(db: Db, ids: number[]): ReviewItem[] {
  if (ids.length === 0) return [];
  const rows = db
    .select({
      q: questions,
      due: reviews.due,
      cardTitle: cards.title,
      cardBody: cards.body,
      cardTakeaway: cards.takeaway,
      topic: topics.name,
    })
    .from(questions)
    .innerJoin(cards, eq(cards.id, questions.cardId))
    .innerJoin(topics, eq(topics.id, cards.topicId))
    .leftJoin(reviews, eq(reviews.questionId, questions.id))
    .where(inArray(questions.id, ids))
    .all();
  const byId = new Map(
    rows.map((r) => [
      r.q.id,
      {
        id: r.q.id,
        cardId: r.q.cardId,
        prompt: r.q.prompt,
        options: r.q.options,
        correctIndex: r.q.correctIndex,
        explanation: r.q.explanation,
        due: r.due,
        card: { id: r.q.cardId, title: r.cardTitle, body: r.cardBody, takeaway: r.cardTakeaway, topic: r.topic },
      } satisfies ReviewItem,
    ]),
  );
  return ids.map((id) => byId.get(id)).filter((x): x is ReviewItem => !!x);
}

/** Answers already given inside the feed for `date`: questionId → selected option. */
export function feedAnswers(db: Db, date: string): Map<number, number> {
  const rows = db
    .select({ questionId: reviewLog.questionId, selectedIndex: reviewLog.selectedIndex })
    .from(reviewLog)
    .where(eq(reviewLog.feedDate, date))
    .all();
  return new Map(rows.map((r) => [r.questionId, r.selectedIndex]));
}
