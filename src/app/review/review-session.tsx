"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuizQuestion } from "@/components/quiz-question";
import { CardRecap } from "@/components/card-recap";
import type { ReviewItem } from "@/lib/srs";
import { enqueue } from "@/lib/outbox";

type Item = ReviewItem & { dueMs: number };

function formatNext(iso: string) {
  const d = new Date(iso);
  const days = Math.round((d.getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return "later today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export function ReviewSession({ items, nextDue }: { items: Item[]; nextDue: string | null }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const item = items[index];

  if (items.length === 0 || !item) {
    const answered = Object.keys(answers).length;
    const right = items.filter((i) => answers[i.id] === i.correctIndex).length;
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-violet-100 text-3xl dark:bg-violet-950">
          {answered ? "🎯" : "✨"}
        </div>
        <h2 className="text-xl font-semibold">{answered ? "Review done" : "Nothing to review"}</h2>
        <p className="text-sm text-balance text-muted-foreground">
          {answered ? `You got ${right} of ${answered} right. ` : "You're all caught up. "}
          {nextDue ? `Next review is due ${formatNext(nextDue)}.` : "Answer quiz questions in your feed to build up reviews."}
        </p>
        <Link href="/today" className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted">
          Back to today
        </Link>
      </section>
    );
  }

  const selected = answers[item.id] ?? null;

  const onAnswer = (i: number) => {
    if (selected !== null) return;
    setAnswers((a) => ({ ...a, [item.id]: i }));
    void enqueue({
      kind: "answer",
      key: `review:${item.id}:${item.dueMs}`,
      questionId: item.id,
      selectedIndex: i,
      answeredAt: new Date().toISOString(),
    });
  };

  const isLast = index === items.length - 1;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-3 px-5 pt-1 pb-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-violet-500"
            initial={false}
            animate={{ width: `${((index + (selected !== null ? 1 : 0)) / items.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {index + 1}/{items.length}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-4"
          >
            <QuizQuestion
              question={item}
              selected={selected}
              onAnswer={onAnswer}
              label={
                <span className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-400">
                  <RotateCcw className="size-3.5" /> Review
                </span>
              }
            />
            <CardRecap card={item.card} />
          </motion.div>
        </AnimatePresence>
      </div>

      <nav className="flex shrink-0 justify-end border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          size="lg"
          className="h-12 rounded-full px-6 text-base"
          disabled={selected === null}
          onClick={() => setIndex((i) => (isLast ? items.length : i + 1))}
        >
          {isLast ? "Finish" : "Next"}
          {isLast ? <Check className="size-5" /> : <ArrowRight className="size-5" />}
        </Button>
      </nav>
    </div>
  );
}
