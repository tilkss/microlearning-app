"use client";

import { useState, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { LANGUAGES } from "@/lib/languages";
import { updateFeedSettings } from "./actions";

type Values = { cards_per_day: number; max_reviews_per_day: number; language: string };

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const btn = "flex size-9 items-center justify-center rounded-full border hover:bg-muted disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{hint}</div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Fewer: ${label}`}>
          <Minus className="size-4" />
        </button>
        <span className="w-6 text-center font-semibold tabular-nums">{value}</span>
        <button type="button" className={btn} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More: ${label}`}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function FeedSettings({ initial }: { initial: Values }) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const update = (patch: Partial<Values>) => {
    const next = { ...values, ...patch };
    setValues(next);
    setSaved(false);
    start(async () => {
      await updateFeedSettings(next);
      setSaved(true);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <Stepper
        label="New cards per day"
        hint="Each from a different topic"
        value={values.cards_per_day}
        min={1}
        max={10}
        onChange={(v) => update({ cards_per_day: v })}
      />
      <Stepper
        label="Reviews per day"
        hint="Due questions added to the feed"
        value={values.max_reviews_per_day}
        min={0}
        max={30}
        onChange={(v) => update({ max_reviews_per_day: v })}
      />
      <label className="flex items-center justify-between gap-3">
        <span>
          <span className="block text-sm font-medium">Card language</span>
          <span className="block text-xs text-muted-foreground">For newly generated cards</span>
        </span>
        <select
          value={values.language}
          onChange={(e) => update({ language: e.target.value })}
          className="h-9 rounded-lg border bg-background px-2 text-sm"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <p className="h-4 text-xs text-muted-foreground" aria-live="polite">
        {pending ? "Saving…" : saved ? "Saved. Applies from the next feed." : ""}
      </p>
    </div>
  );
}
