import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db";
import { endOfLocalDay, getOrCreateFeed, loadFeedCards, localDate } from "@/lib/feed";
import { feedAnswers, loadReviewItems, questionsForCards } from "@/lib/srs";
import { getTimezone } from "@/lib/env";
import { AppHeader } from "@/components/app-header";
import { Feed } from "./feed";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <main className="flex h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <Suspense fallback={<FeedSkeleton />}>
        <TodayFeed />
      </Suspense>
    </main>
  );
}

async function TodayFeed() {
  await connection(); // DB reads must happen per request, never at build time
  const db = getDb();
  const date = localDate(getTimezone());
  const feed = getOrCreateFeed(db, date);
  const cards = loadFeedCards(db, feed.cardIds);
  const answers = feedAnswers(db, date);
  const questionsByCard = Object.fromEntries(questionsForCards(db, feed.cardIds));
  // Drop reviews answered elsewhere (e.g. /review) since the feed was built.
  const dayEnd = endOfLocalDay(getTimezone());
  const reviews = loadReviewItems(db, feed.reviewQuestionIds).filter(
    (r) => answers.has(r.id) || (r.due !== null && r.due <= dayEnd),
  );

  if (cards.length === 0 && reviews.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="text-4xl">📭</div>
        <h2 className="text-xl font-semibold">No cards yet</h2>
        <p className="text-sm text-balance text-muted-foreground">
          You&apos;ve read everything in the library. New cards arrive every night, or you can
          generate some now.
        </p>
        <Link href="/settings" className="mt-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
          Go to Settings → Generate now
        </Link>
      </section>
    );
  }

  return (
    <Feed
      key={date}
      date={date}
      cards={cards}
      questionsByCard={questionsByCard}
      reviews={reviews}
      initialAnswers={Object.fromEntries(answers)}
      initialCompleted={feed.completedAt !== null}
    />
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pt-4" aria-busy>
      <div className="h-1 rounded-full bg-muted" />
      <div className="h-6 w-28 animate-pulse rounded-full bg-muted" />
      <div className="h-8 w-3/4 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
