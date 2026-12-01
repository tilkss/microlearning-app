"use client";

import { ExternalLink, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { topicStyle } from "@/lib/topic-style";
import type { FeedCard } from "@/lib/feed";
import { CardActions } from "@/components/card-actions";

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function LearningCard({ card }: { card: FeedCard }) {
  const style = topicStyle(card.topic);
  return (
    <article className="flex h-full flex-col gap-5">
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
          style.className,
        )}
      >
        <span aria-hidden>{style.emoji}</span>
        {card.topic}
      </span>

      {card.imageUrl && (
        // Plain <img>: remote images from Wikimedia/NASA, cached by the service worker later.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={card.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          // CORS mode where the host allows it, so the service worker can cache a real (non-opaque) response.
          crossOrigin={/(^|\.)wikimedia\.org$/.test(hostname(card.imageUrl)) ? "anonymous" : undefined}
          className="max-h-52 w-full rounded-xl bg-muted object-cover"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}

      <h2 className="text-[1.65rem] leading-tight font-semibold tracking-tight text-balance">
        {card.title}
      </h2>

      <div className="flex flex-col gap-3 text-[1.0625rem] leading-relaxed text-foreground/90">
        {card.body.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <aside className="rounded-xl border-l-4 border-amber-400 bg-amber-50 px-4 py-3 dark:bg-amber-950/40">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-800 uppercase dark:text-amber-300">
          <Lightbulb className="size-3.5" aria-hidden />
          Key takeaway
        </p>
        <p className="text-[0.975rem] leading-snug font-medium">{card.takeaway}</p>
      </aside>

      <CardActions key={card.id} cardId={card.id} favourite={card.favourite} feedback={card.feedback} />

      <footer className="mt-auto flex items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">
          Source: {hostname(card.sourceUrl)} · {card.licence}
        </span>
        <a
          href={card.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
        >
          Go deeper
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </footer>
    </article>
  );
}
