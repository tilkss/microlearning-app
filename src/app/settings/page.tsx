import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { topics } from "@/db/schema";
import { AppHeader } from "@/components/app-header";
import { BUFFER_PER_TOPIC, latestRuns, unreadByTopic } from "@/pipeline/run";
import { cn } from "@/lib/utils";
import { GenerateNow } from "./generate-now";
import { InstallPrompt } from "@/components/install-prompt";
import { getSetting } from "@/lib/settings";
import { isWorkerAlive, latestJob, readHeartbeat, recentErrors } from "@/lib/jobs";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { FeedSettings } from "./feed-settings";
import { TopicsEditor } from "./topics-editor";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-col gap-8 px-5 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
          <PreferencesSections />
        </Suspense>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted" />}>
          <ContentSection />
        </Suspense>
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-semibold">App</h2>
            <p className="text-sm text-muted-foreground">
              Install it to open it like an app. Today&apos;s feed works offline once you&apos;ve opened it.
            </p>
          </div>
          <InstallPrompt />
        </section>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
          <HealthSection />
        </Suspense>
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Account</h2>
          <form action={logout}>
            <Button type="submit" variant="outline" className="h-10 rounded-full px-5">
              Sign out
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}

const STATUS_STYLE: Record<string, string> = {
  running: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  ok: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  error: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
};

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: process.env.APP_TIMEZONE ?? "Europe/Ljubljana",
  dateStyle: "medium",
  timeStyle: "short",
});

async function ContentSection() {
  await connection();
  const db = getDb();
  const runs = latestRuns(db, 5);
  const running = runs.some((r) => r.status === "running");
  const latest = runs[0];

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="font-semibold">Content</h2>
        <p className="text-sm text-muted-foreground">
          New cards are generated every night at 03:00. Each topic is kept topped up to{" "}
          {BUFFER_PER_TOPIC} unread cards. Use the button to run it now.
        </p>
      </div>

      <GenerateNow running={running} />


      {latest && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Recent runs</h3>
          <ul className="flex flex-col gap-1.5 text-sm">
            {runs.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {timeFmt.format(r.startedAt)} · {r.trigger}
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums">+{r.cardsCreated}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[r.status])}>
                    {r.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {latest.error && <p className="text-sm text-destructive">{latest.error}</p>}
          <details className="rounded-lg border bg-muted/40 px-3 py-2" open={running}>
            <summary className="cursor-pointer text-sm font-medium">Log of the latest run</summary>
            <pre className="mt-2 max-h-72 overflow-auto font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
              {latest.log.join("\n") || "(empty)"}
            </pre>
          </details>
        </div>
      )}
    </section>
  );
}

async function PreferencesSections() {
  await connection();
  const db = getDb();
  const unread = unreadByTopic(db);
  const rows = db
    .select()
    .from(topics)
    .orderBy(asc(topics.id))
    .all()
    .map((t) => ({ id: t.id, name: t.name, weight: t.weight, enabled: t.enabled, unread: unread.get(t.id) ?? 0 }));
  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Daily feed</h2>
        <FeedSettings
          initial={{
            cards_per_day: getSetting(db, "cards_per_day"),
            max_reviews_per_day: getSetting(db, "max_reviews_per_day"),
            language: getSetting(db, "language"),
          }}
        />
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="font-semibold">Topics</h2>
        <p className="text-sm text-muted-foreground">
          Higher weight means a topic is picked more often. &quot;More / Less like this&quot; on cards adjusts the
          same weights. The percentage is each topic&apos;s chance per card slot; the small number is unread cards.
        </p>
        <TopicsEditor topics={rows} />
      </section>
    </>
  );
}

function ago(d: Date | null | undefined) {
  if (!d) return "never";
  const mins = Math.round((Date.now() - d.getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

async function HealthSection() {
  await connection();
  const db = getDb();
  const heartbeat = readHeartbeat(db);
  const workerAlive = isWorkerAlive(heartbeat);
  const pipeline = latestJob(db, "pipeline");
  const backup = latestJob(db, "backup");
  const errors = recentErrors(db, 5);

  const row = (label: string, ok: boolean | null, text: string) => (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-2">
        <span
          className={cn("size-2 rounded-full", ok === null ? "bg-muted-foreground/40" : ok ? "bg-emerald-500" : "bg-red-500")}
          aria-hidden
        />
        {label}
      </span>
      <span className="text-right text-muted-foreground">{text}</span>
    </li>
  );

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">Health</h2>
      <ul className="flex flex-col gap-2">
        {row("Worker", heartbeat ? workerAlive : null, heartbeat ? (workerAlive ? `alive, seen ${ago(heartbeat)}` : `not seen since ${ago(heartbeat)}`) : "never started")}
        {row("Last content run", pipeline ? pipeline.status !== "error" : null, pipeline ? `${pipeline.status}, ${ago(pipeline.startedAt)}` : "none yet")}
        {row("Last backup", backup ? backup.status === "ok" : null, backup ? `${backup.status}, ${ago(backup.startedAt)}` : "none yet (nightly at 02:30)")}
      </ul>
      {errors.length > 0 && (
        <details className="rounded-lg border bg-muted/40 px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">Recent errors ({errors.length})</summary>
          <ul className="mt-2 flex flex-col gap-2 text-xs">
            {errors.map((e) => (
              <li key={e.id}>
                <span className="font-medium">{e.kind}</span> · {e.trigger} · {timeFmt.format(e.startedAt)}
                <div className="font-mono break-words text-muted-foreground">{e.error}</div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
