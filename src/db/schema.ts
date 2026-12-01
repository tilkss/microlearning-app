import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`);

export const topics = sqliteTable("topics", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  weight: real("weight").notNull().default(1),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

export const sourceItems = sqliteTable(
  "source_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    source: text("source").notNull(), // adapter id, e.g. "wikipedia", "nasa-apod", "seed"
    url: text("url").notNull().unique(), // dedupe key
    title: text("title").notNull(),
    rawText: text("raw_text").notNull(),
    licence: text("licence").notNull().default(""),
    imageUrl: text("image_url"),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id),
    /** Set when a card was made from it, or when it was given up on (see skipReason). */
    usedAt: integer("used_at", { mode: "timestamp_ms" }),
    skipReason: text("skip_reason"),
    createdAt: createdAt(),
  },
  (t) => [index("source_items_topic_idx").on(t.topicId)],
);

export const cards = sqliteTable(
  "cards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceItemId: integer("source_item_id").references(() => sourceItems.id),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id),
    title: text("title").notNull(),
    body: text("body").notNull(),
    takeaway: text("takeaway").notNull(),
    sourceUrl: text("source_url").notNull(),
    licence: text("licence").notNull(),
    imageUrl: text("image_url"),
    language: text("language").notNull().default("en"),
    createdAt: createdAt(),
  },
  (t) => [index("cards_topic_idx").on(t.topicId)],
);

export const questions = sqliteTable(
  "questions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    cardId: integer("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    prompt: text("prompt").notNull(),
    options: text("options", { mode: "json" }).$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    explanation: text("explanation").notNull(),
  },
  (t) => [index("questions_card_idx").on(t.cardId)],
);

/** FSRS state per question (ts-fsrs Card fields). Used from Phase 3. */
export const reviews = sqliteTable(
  "reviews",
  {
    questionId: integer("question_id")
      .primaryKey()
      .references(() => questions.id, { onDelete: "cascade" }),
    due: integer("due", { mode: "timestamp_ms" }).notNull(),
    stability: real("stability").notNull(),
    difficulty: real("difficulty").notNull(),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    state: integer("state").notNull().default(0),
    scheduledDays: real("scheduled_days").notNull().default(0),
    learningSteps: integer("learning_steps").notNull().default(0),
    lastReview: integer("last_review", { mode: "timestamp_ms" }),
    /** Full ts-fsrs scheduler card (FSRS-7 has fields beyond the columns above). */
    fsrsCard: text("fsrs_card", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  },
  (t) => [index("reviews_due_idx").on(t.due)],
);

export const reviewLog = sqliteTable(
  "review_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    selectedIndex: integer("selected_index").notNull(),
    reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" }).notNull(),
    /** Idempotency key from the client ("feed:<date>:<qid>" / "review:<qid>:<dueMs>"). */
    clientId: text("client_id").notNull(),
    /** Set when answered inside a daily feed (YYYY-MM-DD). */
    feedDate: text("feed_date"),
  },
  (t) => [
    index("review_log_question_idx").on(t.questionId),
    uniqueIndex("review_log_client_id_idx").on(t.clientId),
    index("review_log_feed_date_idx").on(t.feedDate),
  ],
);

export const dailyFeeds = sqliteTable("daily_feeds", {
  date: text("date").primaryKey(), // YYYY-MM-DD in APP_TIMEZONE
  cardIds: text("card_ids", { mode: "json" }).$type<number[]>().notNull(),
  reviewQuestionIds: text("review_question_ids", { mode: "json" })
    .$type<number[]>()
    .notNull(),
  /** Steps (card views + answers) completed so far; resume is derived from review_log. */
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

export const favourites = sqliteTable("favourites", {
  cardId: integer("card_id")
    .primaryKey()
    .references(() => cards.id, { onDelete: "cascade" }),
  savedAt: integer("saved_at", { mode: "timestamp_ms" }).notNull(),
});

/** "More like this" (+1) / "Less like this" (-1) per card; lets a vote be changed or undone. */
export const cardFeedback = sqliteTable("card_feedback", {
  cardId: integer("card_id")
    .primaryKey()
    .references(() => cards.id, { onDelete: "cascade" }),
  value: integer("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

/** Content pipeline runs: status for the UI, a lock against overlapping runs, and a log. */
export const jobRuns = sqliteTable("job_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(), // "pipeline"
  trigger: text("trigger").notNull(), // "cron" | "manual" | "startup" | "cli"
  status: text("status").notNull(), // "running" | "ok" | "error"
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
  cardsCreated: integer("cards_created").notNull().default(0),
  log: text("log", { mode: "json" }).$type<string[]>().notNull().default([]),
  error: text("error"),
});

export type JobRun = typeof jobRuns.$inferSelect;
export type Topic = typeof topics.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type DailyFeed = typeof dailyFeeds.$inferSelect;
