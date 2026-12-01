import { z } from "zod";

/** Items the client queues in IndexedDB and POSTs to /api/outbox (shared client/server). */
export const AnswerItem = z.object({
  kind: z.literal("answer"),
  key: z.string().min(3).max(100), // = clientId (idempotency key)
  questionId: z.number().int().positive(),
  selectedIndex: z.number().int().min(0).max(3),
  feedDate: z.iso.date().optional(),
  answeredAt: z.iso.datetime(),
});

export const ProgressItem = z.object({
  kind: z.literal("progress"),
  key: z.string().min(3).max(100), // "progress:<date>"; newer replaces older locally
  date: z.iso.date(),
  stepsDone: z.number().int().min(0).max(500),
  completed: z.boolean(),
});

export const FavouriteItem = z.object({
  kind: z.literal("favourite"),
  key: z.string().min(3).max(100), // "fav:<cardId>"; latest wins
  cardId: z.number().int().positive(),
  saved: z.boolean(),
});

export const FeedbackItem = z.object({
  kind: z.literal("feedback"),
  key: z.string().min(3).max(100), // "fb:<cardId>"; latest wins
  cardId: z.number().int().positive(),
  value: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
});

export const OutboxItem = z.discriminatedUnion("kind", [AnswerItem, ProgressItem, FavouriteItem, FeedbackItem]);
export type OutboxItem = z.infer<typeof OutboxItem>;

export const OutboxRequest = z.object({ items: z.array(z.unknown()).min(1).max(200) });

/** Per-item result: "ok" (delete), "invalid" (permanent failure: delete), "retry" (keep). */
export type OutboxResult = { key: string; status: "ok" | "invalid" | "retry" };
