import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AppHeader } from "@/components/app-header";
import { getTimezone } from "@/lib/env";
import { getStats, type DayStatus } from "@/lib/stats";
import { topicStyle } from "@/lib/topic-style";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage() {
  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-col gap-8 px-5 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <h1 className="text-2xl font-semibold tracking-tight">Stats</h1>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
          <StatsBody />
        </Suspense>
      </div>
    </main>
  );
}

const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const STATUS_LABEL: Record<DayStatus, string> = { done: "Finished", partial: "Started", none: "No feed" };

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

async function StatsBody() {
  await connection();
  const s = getStats(getDb(), getTimezone());
  const topicsRanked = [...s.byTopic].sort((a, b) => (b.accuracy ?? -1) - (a.accuracy ?? -1));

  return (
    <>
      {/* Hero: the one number this page leads with */}
      <section className="flex items-end gap-4">
        <div>
          <div className="text-sm text-muted-foreground">Current streak</div>
          <div className="text-6xl leading-none font-semibold tracking-tight">
            {s.streak.current}
            <span className="ml-2 text-2xl font-medium text-muted-foreground">{s.streak.current === 1 ? "day" : "days"}</span>
          </div>
        </div>
        <div className="mb-1 text-sm text-muted-foreground">
          {s.streak.current > 0 ? "🔥" : "Finish today's feed to start one."} Longest: {s.streak.longest}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2">
        <Tile label="Cards read" value={s.cardsRead.toLocaleString("en")} sub={`${s.daysCompleted} days finished`} />
        <Tile label="Quiz accuracy" value={pct(s.accuracy)} sub={`${s.correct} of ${s.answered} answers`} />
        <Tile label="Due for review" value={String(s.dueNow)} />
        <Tile label="Saved cards" value={String(s.saved)} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Last 30 days</h2>
          <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[var(--viz-1)]" />Finished</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[var(--viz-1-soft)]" />Started</span>
          </div>
        </div>
        <ol className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1" aria-label="Daily feed activity, last 30 days">
          {s.last30.map((d) => {
            const label = `${dayFmt.format(new Date(`${d.date}T12:00:00Z`))}: ${STATUS_LABEL[d.status]}`;
            return (
              <li
                key={d.date}
                title={label}
                aria-label={label}
                className={cn(
                  "aspect-square rounded-[3px]",
                  d.status === "done" && "bg-[var(--viz-1)]",
                  d.status === "partial" && "bg-[var(--viz-1-soft)]",
                  d.status === "none" && "bg-[var(--viz-empty)]",
                  d.date === s.today && "ring-2 ring-foreground/40 ring-offset-1 ring-offset-background",
                )}
              />
            );
          })}
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Accuracy by topic</h2>
        <ul className="flex flex-col gap-3">
          {topicsRanked.map((t) => {
            const label = t.answered
              ? `${t.topic}: ${pct(t.accuracy)} (${t.correct} of ${t.answered} correct)`
              : `${t.topic}: no answers yet`;
            return (
              <li key={t.topic} title={label} aria-label={label} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate">
                    {topicStyle(t.topic).emoji} {t.topic}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {t.answered ? (
                      <>
                        <span className="font-medium text-foreground">{pct(t.accuracy)}</span> · {t.correct}/{t.answered}
                      </>
                    ) : (
                      "–"
                    )}
                  </span>
                </div>
                <div className="h-2.5 w-full border-l border-foreground/25">
                  {t.answered > 0 && (
                    <div
                      className="h-full rounded-r-[4px] bg-[var(--viz-1)]"
                      style={{ width: `${Math.max((t.accuracy ?? 0) * 100, 1)}%` }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">All answers, including reviews. Hover or long-press a bar for details.</p>
      </section>
    </>
  );
}
