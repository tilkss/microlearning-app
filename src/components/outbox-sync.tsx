"use client";

import { useEffect, useState } from "react";
import { CloudOff } from "lucide-react";
import { flush, onPendingChange } from "@/lib/outbox";

/**
 * Mounted once in the root layout: flushes the offline queue on start,
 * when coming back online and when the app regains focus. Shows a small
 * pill while answers are waiting to sync.
 */
export function OutboxSync() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = onPendingChange(setPending);
    const goOnline = () => {
      setOnline(true);
      void flush();
    };
    const goOffline = () => setOnline(false);
    const onVisible = () => document.visibilityState === "visible" && void flush();

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    document.addEventListener("visibilitychange", onVisible);
    queueMicrotask(() => {
      setOnline(navigator.onLine);
      void flush();
    });
    const retry = setInterval(() => void flush(), 60_000);
    return () => {
      unsubscribe();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(retry);
    };
  }, []);

  if (online && pending === 0) return null;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-50 flex justify-center"
    >
      <span className="flex items-center gap-1.5 rounded-full bg-foreground/90 px-3 py-1 text-xs font-medium text-background shadow">
        <CloudOff className="size-3.5" />
        {online ? "Syncing…" : "Offline"}
        {pending > 0 && ` · ${pending} to sync`}
      </span>
    </div>
  );
}
