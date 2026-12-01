"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { LearningCard } from "@/components/learning-card";
import type { FeedCard } from "@/lib/feed";
import { topicStyle } from "@/lib/topic-style";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function FavouritesList({ items }: { items: (FeedCard & { savedAt: string })[] }) {
  const [open, setOpen] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
        <div className="text-3xl">🔖</div>
        <p className="text-sm text-balance text-muted-foreground">
          Nothing saved yet. Tap <span className="font-medium text-foreground">Save</span> on a card you want to keep.
        </p>
        <Link href="/today" className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
          Go to today&apos;s feed
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {items.map((card) => {
        const isOpen = open === card.id;
        return (
          <li key={card.id} className="rounded-xl border">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : card.id)}
              aria-expanded={isOpen}
              className="flex w-full items-start gap-3 px-4 py-3 text-left"
            >
              <span className="text-lg leading-6" aria-hidden>
                {topicStyle(card.topic).emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug">{card.title}</span>
                {!isOpen && <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{card.takeaway}</span>}
                <span className="mt-1 block text-xs text-muted-foreground">
                  {card.topic} · saved {dateFmt.format(new Date(card.savedAt))}
                </span>
              </span>
              <ChevronDown className={cn("mt-1 size-4 shrink-0 transition-transform", isOpen && "rotate-180")} />
            </button>
            {isOpen && (
              <div className="border-t px-4 pt-4 pb-4">
                <LearningCard card={card} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
