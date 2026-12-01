/**
 * Background worker (separate process, same codebase and SQLite file as the app):
 *   03:00  content pipeline (PIPELINE_CRON)
 *   02:30  SQLite backup via scripts/backup.sh (BACKUP_CRON)
 *   every 5 min  heartbeat, so Settings can tell whether the worker is alive
 * Failures (including crashes) are recorded in job_runs and shown in Settings.
 *
 *   dev:  npm run worker            (or `npm run pipeline` for a one-off run)
 *   prod: node dist/worker.cjs      (docker compose service "worker")
 */
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import cron from "node-cron";
import { and, desc, eq } from "drizzle-orm";
import { closeDb, getDb } from "@/db";
import { jobRuns } from "@/db/schema";
import { getTimezone } from "@/lib/env";
import { recordJob, writeHeartbeat } from "@/lib/jobs";
import { runPipeline } from "@/pipeline/run";

const PIPELINE_CRON = process.env.PIPELINE_CRON ?? "0 3 * * *";
const BACKUP_CRON = process.env.BACKUP_CRON ?? "30 2 * * *";
const BACKUP_SCRIPT = process.env.BACKUP_SCRIPT ?? path.resolve("scripts/backup.sh");
const CATCH_UP_AFTER_MS = 26 * 60 * 60_000;

const run = promisify(execFile);

function errorMessage(err: unknown) {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

/** Last-resort error log: console + job_runs (if the DB is usable). */
function logWorkerError(where: string, err: unknown) {
  console.error(`[worker] ${where}`, err);
  try {
    recordJob(getDb(), {
      kind: "worker",
      trigger: where,
      status: "error",
      startedAt: new Date(),
      error: errorMessage(err),
      log: err instanceof Error && err.stack ? err.stack.split("\n").slice(0, 8) : [],
    });
  } catch (dbErr) {
    console.error("[worker] could not record error in DB", dbErr);
  }
}

export async function runBackup(trigger: string) {
  const startedAt = new Date();
  try {
    const { stdout, stderr } = await run("sh", [BACKUP_SCRIPT], { timeout: 10 * 60_000, env: process.env });
    const lines = [stdout.trim(), stderr.trim()].filter(Boolean);
    recordJob(getDb(), { kind: "backup", trigger, status: "ok", startedAt, log: lines });
    console.log("[worker] backup ok:", stdout.trim());
  } catch (err) {
    const e = err as { stderr?: string };
    recordJob(getDb(), {
      kind: "backup",
      trigger,
      status: "error",
      startedAt,
      error: errorMessage(err),
      log: e.stderr ? e.stderr.trim().split("\n").slice(-8) : [],
    });
    console.error("[worker] backup failed", err);
  }
}

async function main() {
  const db = getDb(); // applies migrations
  const timezone = getTimezone();

  if (process.argv.includes("--once")) {
    const result = await runPipeline(db, "cli");
    console.log(JSON.stringify(result));
    closeDb();
    process.exit(result.started && result.status === "ok" ? 0 : 1);
  }
  if (process.argv.includes("--backup")) {
    await runBackup("cli");
    closeDb();
    return;
  }

  process.on("unhandledRejection", (reason) => logWorkerError("unhandledRejection", reason));
  process.on("uncaughtException", (err) => {
    logWorkerError("uncaughtException", err);
    process.exit(1); // let Docker restart us in a clean state
  });

  const pipelineTask = cron.schedule(
    PIPELINE_CRON,
    async () => {
      // runPipeline records its own failures; this catches anything that escapes it.
      try {
        const result = await runPipeline(getDb(), "cron");
        console.log("[worker] scheduled run:", JSON.stringify(result));
      } catch (err) {
        logWorkerError("pipeline", err);
      }
    },
    { timezone, name: "content-pipeline", noOverlap: true },
  );
  const backupTask = cron.schedule(BACKUP_CRON, () => runBackup("cron"), {
    timezone,
    name: "backup",
    noOverlap: true,
  });

  writeHeartbeat(db);
  const heartbeat = setInterval(() => {
    try {
      writeHeartbeat(getDb());
    } catch (err) {
      console.error("[worker] heartbeat failed", err);
    }
  }, 5 * 60_000);

  console.log(`[worker] started; pipeline "${PIPELINE_CRON}", backup "${BACKUP_CRON}" (${timezone})`);

  // Catch up if the VM was down at 03:00 (no successful run in the last ~day).
  const lastOk = db
    .select({ startedAt: jobRuns.startedAt })
    .from(jobRuns)
    .where(and(eq(jobRuns.kind, "pipeline"), eq(jobRuns.status, "ok")))
    .orderBy(desc(jobRuns.id))
    .limit(1)
    .get();
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("[worker] ANTHROPIC_API_KEY is not set; scheduled runs will fail until it is");
  } else if (!lastOk || Date.now() - lastOk.startedAt.getTime() > CATCH_UP_AFTER_MS) {
    console.log("[worker] no recent successful run; running now");
    runPipeline(db, "startup")
      .then((r) => console.log("[worker] startup run:", JSON.stringify(r)))
      .catch((err) => logWorkerError("startup run", err));
  }

  const shutdown = (signal: string) => {
    console.log(`[worker] ${signal}, shutting down`);
    pipelineTask.stop();
    backupTask.stop();
    clearInterval(heartbeat);
    closeDb();
    process.exit(0);
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  logWorkerError("startup", err);
  process.exit(1);
});
