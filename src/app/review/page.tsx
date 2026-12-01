import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AppHeader } from "@/components/app-header";
import { dueQuestionIds, loadReviewItems, nextDueAt } from "@/lib/srs";
import { ReviewSession } from "./review-session";

export const metadata: Metadata = { title: "Review" };

/** At most this many questions per session; the rest stay due for the next one. */
const SESSION_SIZE = 20;

export default function ReviewPage() {
  return (
    <main className="flex h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <Suspense fallback={<div className="mx-5 mt-4 h-48 animate-pulse rounded-xl bg-muted" />}>
        <DueReviews />
      </Suspense>
    </main>
  );
}

async function DueReviews() {
  await connection();
  const db = getDb();
  const now = new Date();
  const items = loadReviewItems(db, dueQuestionIds(db, now, SESSION_SIZE));
  const next = nextDueAt(db);
  return (
    <ReviewSession
      items={items.map((i) => ({ ...i, dueMs: i.due?.getTime() ?? 0 }))}
      nextDue={next && next > now ? next.toISOString() : null}
    />
  );
}
