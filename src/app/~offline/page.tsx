import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline" };

/** Precached by the service worker; shown for pages that aren't cached yet. */
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted text-3xl">📡</div>
      <h1 className="text-xl font-semibold">You&apos;re offline</h1>
      <p className="text-sm text-balance text-muted-foreground">
        This page isn&apos;t saved on your device. Today&apos;s feed works offline once you&apos;ve
        opened it, and your answers sync when you&apos;re back online.
      </p>
      <Link href="/today" className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
        Open today&apos;s feed
      </Link>
    </main>
  );
}
