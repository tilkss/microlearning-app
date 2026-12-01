"use client";

import { useState, useTransition } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { topicStyle } from "@/lib/topic-style";
import { cn } from "@/lib/utils";
import { updateTopic } from "./actions";

type TopicRow = { id: number; name: string; weight: number; enabled: boolean; unread: number };

/**
 * Weights use a log scale on the slider so ×0.5 and ×2 sit symmetrically
 * around ×1. "More/Less like this" on cards nudge the same numbers.
 */
const MIN = 0.2;
const MAX = 5;
const toSlider = (w: number) => Math.log(w);
const fromSlider = (v: number) => Math.round(Math.exp(v) * 10) / 10;

function TopicRowEditor({ topic, share }: { topic: TopicRow; share: number }) {
  const [enabled, setEnabled] = useState(topic.enabled);
  const [weight, setWeight] = useState(topic.weight);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const save = (patch: { enabled?: boolean; weight?: number }) =>
    start(async () => {
      const res = await updateTopic({ id: topic.id, ...patch });
      setError(res.error);
      if (res.error && patch.enabled === false) setEnabled(true);
    });

  return (
    <li className={cn("flex flex-col gap-2 py-3", pending && "opacity-70")}>
      <div className="flex items-center gap-3">
        <span className="text-lg" aria-hidden>
          {topicStyle(topic.name).emoji}
        </span>
        <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", !enabled && "text-muted-foreground")}>
          {topic.name}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums" title={`${topic.unread} unread cards · chance of being picked for a card slot`}>
          <span className={cn(topic.unread === 0 && enabled && "text-destructive")}>{topic.unread}</span> ·{" "}
          {enabled ? `${Math.round(share * 100)}%` : "off"}
        </span>
        <Switch
          checked={enabled}
          onCheckedChange={(v) => {
            setEnabled(v);
            save({ enabled: v });
          }}
          aria-label={`${topic.name} enabled`}
        />
      </div>
      {enabled && (
        <div className="flex items-center gap-3 pl-8">
          <Slider
            min={toSlider(MIN)}
            max={toSlider(MAX)}
            step={0.01}
            value={[toSlider(weight)]}
            onValueChange={([v]) => setWeight(fromSlider(v))}
            onValueCommit={([v]) => save({ weight: fromSlider(v) })}
            aria-label={`${topic.name} weight`}
            className="flex-1"
          />
          <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">×{weight.toFixed(1)}</span>
        </div>
      )}
      {error && <p className="pl-8 text-xs text-destructive">{error}</p>}
    </li>
  );
}

export function TopicsEditor({ topics }: { topics: TopicRow[] }) {
  const total = topics.filter((t) => t.enabled).reduce((s, t) => s + t.weight, 0) || 1;
  return (
    <ul className="divide-y">
      {topics.map((t) => (
        <TopicRowEditor key={t.id} topic={t} share={t.weight / total} />
      ))}
    </ul>
  );
}
