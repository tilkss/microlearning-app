"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateNow, type GenerateNowState } from "./actions";

/** "Generate now" button. While a run is active it refreshes the page every few seconds. */
export function GenerateNow({ running }: { running: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<GenerateNowState>({});
  const [pending, startTransition] = useTransition();
  const [kicked, setKicked] = useState(false);

  const active = running || kicked || pending;

  useEffect(() => {
    if (!running && !kicked) return;
    const id = setInterval(() => router.refresh(), 3000);
    // The server marks the run as running shortly after the click; stop "kicked" once it's visible.
    const settle = setTimeout(() => setKicked(false), 6000);
    return () => {
      clearInterval(id);
      clearTimeout(settle);
    };
  }, [running, kicked, router]);

  return (
    <div className="flex flex-col gap-2">
      <Button
        size="lg"
        className="h-11 rounded-full"
        disabled={active}
        onClick={() =>
          startTransition(async () => {
            const result = await generateNow();
            setState(result);
            if (!result.error) setKicked(true);
            router.refresh();
          })
        }
      >
        {active ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {active ? "Generating…" : "Generate now"}
      </Button>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.message && !state.error && <p className="text-sm text-muted-foreground">{state.message}</p>}
    </div>
  );
}
