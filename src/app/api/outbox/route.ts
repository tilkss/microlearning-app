import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { recordProgress } from "@/lib/feed";
import { OutboxItem, OutboxRequest, type OutboxResult } from "@/lib/outbox-schema";
import { getSession } from "@/lib/session";
import { recordAnswer } from "@/lib/srs";
import { setCardFeedback, setFavourite } from "@/lib/preferences";

/**
 * Sync endpoint for the client's offline queue (answers, feed progress, favourites, More/Less votes).
 * A plain route instead of Server Actions: action IDs change between
 * deploys, and queued items must survive an app update.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session.loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = OutboxRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const db = getDb();
  const results: OutboxResult[] = [];
  for (const raw of body.data.items) {
    const parsed = OutboxItem.safeParse(raw);
    const key = typeof (raw as { key?: unknown })?.key === "string" ? (raw as { key: string }).key : "";
    if (!parsed.success) {
      results.push({ key, status: "invalid" });
      continue;
    }
    const item = parsed.data;
    try {
      if (item.kind === "answer") {
        await recordAnswer(db, {
          questionId: item.questionId,
          selectedIndex: item.selectedIndex,
          clientId: item.key,
          feedDate: item.feedDate,
          answeredAt: new Date(item.answeredAt),
        });
      } else if (item.kind === "progress") {
        recordProgress(db, item.date, item.stepsDone, item.completed);
      } else if (item.kind === "favourite") {
        setFavourite(db, item.cardId, item.saved);
      } else {
        setCardFeedback(db, item.cardId, item.value);
      }
      results.push({ key: item.key, status: "ok" });
    } catch (err) {
      // Unknown question/card (e.g. deleted) can never succeed; anything else may.
      const permanent = err instanceof Error && /^Unknown (question|card)/.test(err.message);
      console.error("[outbox]", item.key, err);
      results.push({ key: item.key, status: permanent ? "invalid" : "retry" });
    }
  }
  return NextResponse.json({ results });
}
