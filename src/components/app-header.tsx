import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { BarChart3, Bookmark, RotateCcw, Settings } from "lucide-react";
import { getDb } from "@/db";
import { dueCount } from "@/lib/srs";

const iconBtn =
  "relative flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted";

export function AppHeader() {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between px-4">
      <Link href="/today" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="flex size-6 items-center justify-center rounded-md bg-primary text-xs text-primary-foreground">
          ✦
        </span>
        Daily Spark
      </Link>
      <div className="flex items-center">
        <Link href="/review" className={iconBtn} aria-label="Review">
          <RotateCcw className="size-4" />
          <Suspense>
            <DueBadge />
          </Suspense>
        </Link>
        <Link href="/favourites" className={iconBtn} aria-label="Saved cards">
          <Bookmark className="size-4" />
        </Link>
        <Link href="/stats" className={iconBtn} aria-label="Stats">
          <BarChart3 className="size-4" />
        </Link>
        <Link href="/settings" className={iconBtn} aria-label="Settings">
          <Settings className="size-4" />
        </Link>
      </div>
    </header>
  );
}

async function DueBadge() {
  await connection();
  const n = dueCount(getDb());
  if (n === 0) return null;
  return (
    <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-semibold text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}
