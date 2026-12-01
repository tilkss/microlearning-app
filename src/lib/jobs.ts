import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { jobRuns, settings } from "@/db/schema";

/** Records a finished job (backup, worker error, …) in job_runs so Settings can show it. */
export function recordJob(
  db: Db,
  job: { kind: string; trigger: string; status: "ok" | "error"; startedAt: Date; log?: string[]; error?: string },
) {
  db.insert(jobRuns)
    .values({
      kind: job.kind,
      trigger: job.trigger,
      status: job.status,
      startedAt: job.startedAt,
      finishedAt: new Date(),
      log: job.log ?? [],
      error: job.error ?? null,
    })
    .run();
}

export function latestJob(db: Db, kind: string) {
  return db.select().from(jobRuns).where(eq(jobRuns.kind, kind)).orderBy(desc(jobRuns.id)).limit(1).get();
}

export function recentErrors(db: Db, limit = 5) {
  return db
    .select()
    .from(jobRuns)
    .where(eq(jobRuns.status, "error"))
    .orderBy(desc(jobRuns.id))
    .limit(limit)
    .all();
}

/** Internal (non-user) values in the settings table, e.g. the worker heartbeat. */
const HEARTBEAT_KEY = "system:worker_heartbeat";

export function writeHeartbeat(db: Db) {
  const value = new Date().toISOString();
  db.insert(settings)
    .values({ key: HEARTBEAT_KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
}

export function readHeartbeat(db: Db): Date | null {
  const row = db.select().from(settings).where(eq(settings.key, HEARTBEAT_KEY)).get();
  return typeof row?.value === "string" ? new Date(row.value) : null;
}


/** The worker writes a heartbeat every 5 minutes; 15 minutes of silence means it's down. */
export function isWorkerAlive(heartbeat: Date | null, now = new Date()) {
  return heartbeat !== null && now.getTime() - heartbeat.getTime() < 15 * 60_000;
}
