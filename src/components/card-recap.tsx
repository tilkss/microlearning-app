"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { topicStyle } from "@/lib/topic-style";

type Props = { card: { title: string; body: string; takeaway: string; topic: string } };

/** Collapsible "which card was this from?" context for review questions. */
export function CardRecap({ card }: Props) {
  const [open, setOpen] = useState(false);
  const style = topicStyle(card.topic);
  return (
    <div className="rounded-xl border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm"
        aria-expanded={open}
      >
        <span aria-hidden>{style.emoji}</span>
        <span className="min-w-0 flex-1 truncate">
          From: <span className="font-medium">{card.title}</span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t px-4 py-3 text-[0.95rem] leading-relaxed text-foreground/90">
          {card.body.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p className="font-medium">💡 {card.takeaway}</p>
        </div>
      )}
    </div>
  );
}
