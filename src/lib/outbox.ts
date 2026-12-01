"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { OutboxItem, OutboxResult } from "./outbox-schema";

/**
 * Client-side outbox: answers and progress go into IndexedDB first, then are
 * POSTed to /api/outbox. Anything that can't be sent (offline, server down,
 * session expired) stays queued and is retried on `online`, on focus, and on
 * the next app start. Server-side writes are idempotent per item key.
 */
interface OutboxDB extends DBSchema {
  items: { key: string; value: OutboxItem & { queuedAt: number } };
}

let dbPromise: Promise<IDBPDatabase<OutboxDB>> | null = null;
function db() {
  dbPromise ??= openDB<OutboxDB>("daily-spark", 1, {
    upgrade(d) {
      d.createObjectStore("items", { keyPath: "key" });
    },
  });
  return dbPromise;
}

type Listener = (pending: number) => void;
const listeners = new Set<Listener>();
export function onPendingChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
async function notify() {
  try {
    const n = await (await db()).count("items");
    listeners.forEach((l) => l(n));
  } catch {
    /* IndexedDB unavailable */
  }
}

export async function enqueue(item: OutboxItem) {
  try {
    const d = await db();
    if (item.kind === "progress") {
      // Keep the furthest progress if an older one is still queued.
      const prev = await d.get("items", item.key);
      if (prev?.kind === "progress") {
        item = { ...item, stepsDone: Math.max(prev.stepsDone, item.stepsDone), completed: prev.completed || item.completed };
      }
    }
    await d.put("items", { ...item, queuedAt: Date.now() });
  } catch (err) {
    // No IndexedDB (private mode etc.): fall back to a direct send.
    console.warn("[outbox] IndexedDB unavailable, sending directly", err);
    await send([item]).catch(() => undefined);
    return;
  }
  void notify();
  void flush();
}

async function send(items: OutboxItem[]): Promise<OutboxResult[] | null> {
  const res = await fetch("/api/outbox", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
    credentials: "same-origin",
  });
  if (!res.ok) return null; // 401 / 5xx: keep everything, try later
  return ((await res.json()) as { results: OutboxResult[] }).results;
}

let flushing: Promise<void> | null = null;

/** Sends everything queued. Safe to call often; concurrent calls share one run. */
export function flush(): Promise<void> {
  flushing ??= (async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      const d = await db();
      const queued = (await d.getAll("items")).sort((a, b) => a.queuedAt - b.queuedAt);
      for (let i = 0; i < queued.length; i += 50) {
        const batch = queued.slice(i, i + 50);
        // Strip the local-only queuedAt field before sending.
        const results = await send(
          batch.map((b) => {
            const item: Partial<typeof b> = { ...b };
            delete item.queuedAt;
            return item as OutboxItem;
          }),
        );
        if (!results) return;
        const tx = d.transaction("items", "readwrite");
        for (const r of results) {
          if (r.status !== "retry") {
            // Only delete if it wasn't replaced (e.g. newer progress) while we were sending.
            const current = await tx.store.get(r.key);
            const sent = batch.find((b) => b.key === r.key);
            if (current && sent && current.queuedAt === sent.queuedAt) await tx.store.delete(r.key);
          }
        }
        await tx.done;
      }
    } catch (err) {
      console.warn("[outbox] flush failed, will retry", err);
    } finally {
      flushing = null;
      void notify();
    }
  })();
  return flushing;
}

/** Answers still queued locally whose key starts with `prefix`: questionId → selected option. */
export async function pendingAnswers(prefix: string): Promise<Record<number, number>> {
  try {
    const items = await (await db()).getAll("items");
    const out: Record<number, number> = {};
    for (const i of items) if (i.kind === "answer" && i.key.startsWith(prefix)) out[i.questionId] = i.selectedIndex;
    return out;
  } catch {
    return {};
  }
}
