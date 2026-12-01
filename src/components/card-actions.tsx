"use client";

import { useState } from "react";
import { Bookmark, ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { enqueue } from "@/lib/outbox";

type Props = { cardId: number; favourite: boolean; feedback: number };

const pill =
  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors active:scale-95";

/** Save + More/Less like this. Optimistic; changes go through the offline outbox. */
export function CardActions({ cardId, favourite: initialFav, feedback: initialFeedback }: Props) {
  const [favourite, setFavourite] = useState(initialFav);
  const [feedback, setFeedback] = useState(initialFeedback);

  const toggleFavourite = () => {
    const saved = !favourite;
    setFavourite(saved);
    void enqueue({ kind: "favourite", key: `fav:${cardId}`, cardId, saved });
  };
  const vote = (v: 1 | -1) => {
    const value = feedback === v ? 0 : v; // tap again to undo
    setFeedback(value);
    void enqueue({ kind: "feedback", key: `fb:${cardId}`, cardId, value });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleFavourite}
        aria-pressed={favourite}
        className={cn(
          pill,
          favourite ? "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200" : "hover:bg-muted",
        )}
      >
        <Bookmark className={cn("size-3.5", favourite && "fill-current")} aria-hidden />
        {favourite ? "Saved" : "Save"}
      </button>
      <button
        type="button"
        onClick={() => vote(1)}
        aria-pressed={feedback === 1}
        className={cn(pill, feedback === 1 ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200" : "hover:bg-muted")}
      >
        <ThumbsUp className={cn("size-3.5", feedback === 1 && "fill-current")} aria-hidden />
        More like this
      </button>
      <button
        type="button"
        onClick={() => vote(-1)}
        aria-pressed={feedback === -1}
        className={cn(pill, feedback === -1 ? "border-foreground/40 bg-muted" : "hover:bg-muted")}
      >
        <ThumbsDown className={cn("size-3.5", feedback === -1 && "fill-current")} aria-hidden />
        Less
      </button>
    </div>
  );
}
