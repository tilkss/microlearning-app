import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AppHeader } from "@/components/app-header";
import { listFavourites } from "@/lib/preferences";
import { FavouritesList } from "./favourites-list";

export const metadata: Metadata = { title: "Saved" };

export default function FavouritesPage() {
  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-5 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <h1 className="text-2xl font-semibold tracking-tight">Saved cards</h1>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted" />}>
          <Favourites />
        </Suspense>
      </div>
    </main>
  );
}

async function Favourites() {
  await connection();
  const items = listFavourites(getDb()).map((f) => ({
    id: f.id,
    title: f.title,
    body: f.body,
    takeaway: f.takeaway,
    sourceUrl: f.sourceUrl,
    licence: f.licence,
    imageUrl: f.imageUrl,
    topic: f.topic,
    favourite: true,
    feedback: f.feedback ?? 0,
    savedAt: f.savedAt.toISOString(),
  }));
  return <FavouritesList items={items} />;
}
