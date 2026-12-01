"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LearningCard } from "@/components/learning-card";
import { QuizQuestion } from "@/components/quiz-question";
import { CardRecap } from "@/components/card-recap";
import type { FeedCard } from "@/lib/feed";
import type { QuizQuestion as Question, ReviewItem } from "@/lib/srs";
import { cn } from "@/lib/utils";
import { enqueue, pendingAnswers } from "@/lib/outbox";
import { DoneForToday } from "./done";

const SWIPE_THRESHOLD = 90;

const variants = {
  enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%", opacity: 0.4 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? "-35%" : "35%", opacity: 0 }),
};

/** One screen of the feed. `item` groups steps into progress-bar segments. */
type Step =
  | { kind: "card"; key: string; item: number; card: FeedCard }
  | { kind: "question"; key: string; item: number; question: Question; card: FeedCard; n: number }
  | { kind: "review"; key: string; item: number; review: ReviewItem; n: number; of: number };

type Props = {
  date: string;
  cards: FeedCard[];
  questionsByCard: Record<number, Question[]>;
  reviews: ReviewItem[];
  initialAnswers: Record<number, number>;
  initialCompleted: boolean;
};

function buildSteps(cards: FeedCard[], questionsByCard: Record<number, Question[]>, reviews: ReviewItem[]) {
  const steps: Step[] = [];
  cards.forEach((card, item) => {
    steps.push({ kind: "card", key: `c${card.id}`, item, card });
    (questionsByCard[card.id] ?? []).forEach((question, i) =>
      steps.push({ kind: "question", key: `q${question.id}`, item, question, card, n: i + 1 }),
    );
  });
  reviews.forEach((review, i) =>
    steps.push({ kind: "review", key: `r${review.id}`, item: cards.length, review, n: i + 1, of: reviews.length }),
  );
  return steps;
}

const questionOf = (s: Step) => (s.kind === "question" ? s.question : s.kind === "review" ? s.review : null);

export function Feed({ date, cards, questionsByCard, reviews, initialAnswers, initialCompleted }: Props) {
  const steps = useMemo(() => buildSteps(cards, questionsByCard, reviews), [cards, questionsByCard, reviews]);
  const itemCount = cards.length + (reviews.length > 0 ? 1 : 0);
  const [answers, setAnswers] = useState<Record<number, number>>(initialAnswers);

  // Resume at the first unanswered question; a card counts as read once one of its questions is answered.
  const [index, setIndex] = useState(() => {
    const firstOpen = steps.findIndex((s) => {
      const q = questionOf(s);
      if (q) return initialAnswers[q.id] === undefined;
      const qs = s.kind === "card" ? (questionsByCard[s.card.id] ?? []) : [];
      return !qs.some((x) => initialAnswers[x.id] !== undefined);
    });
    return firstOpen === -1 ? Math.max(steps.length - 1, 0) : firstOpen;
  });
  const [done, setDone] = useState(
    () =>
      initialCompleted ||
      (steps.some((s) => questionOf(s)) &&
        steps.every((s) => !questionOf(s) || initialAnswers[questionOf(s)!.id] !== undefined)),
  );
  const [direction, setDirection] = useState(1);

  const step = steps[index];
  const currentQuestion = step ? questionOf(step) : null;
  const blocked = currentQuestion !== null && answers[currentQuestion.id] === undefined;
  const isLast = index === steps.length - 1;

  const persist = useCallback(
    (stepsDone: number, completed: boolean) => {
      void enqueue({ kind: "progress", key: `progress:${date}`, date, stepsDone, completed });
    },
    [date],
  );

  const go = useCallback(
    (delta: 1 | -1) => {
      if (delta === 1 && blocked) return;
      if (delta === 1 && isLast) {
        persist(steps.length, true);
        setDone(true);
        return;
      }
      const next = index + delta;
      if (next < 0) return;
      setDirection(delta);
      setIndex(next);
      if (delta === 1) persist(next, false);
    },
    [blocked, isLast, index, steps.length, persist],
  );

  const answer = useCallback(
    (question: Question, selectedIndex: number) => {
      if (answers[question.id] !== undefined) return;
      setAnswers((a) => ({ ...a, [question.id]: selectedIndex }));
      // Queued in IndexedDB first, so answers given offline sync later.
      void enqueue({
        kind: "answer",
        key: `feed:${date}:${question.id}`,
        questionId: question.id,
        selectedIndex,
        feedDate: date,
        answeredAt: new Date().toISOString(),
      });
    },
    [answers, date],
  );

  // A cached copy of this page (offline) doesn't know about answers still queued locally.
  useEffect(() => {
    let cancelled = false;
    pendingAnswers(`feed:${date}:`).then((queued) => {
      if (!cancelled && Object.keys(queued).length) setAnswers((a) => ({ ...queued, ...a }));
    });
    return () => {
      cancelled = true;
    };
  }, [date]);

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      const q = currentQuestion;
      if (q && ["1", "2", "3", "4"].includes(e.key)) answer(q, Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, done, currentQuestion, answer]);

  if (done || !step) {
    const answeredIds = steps.map(questionOf).filter((q): q is Question => !!q && answers[q.id] !== undefined);
    const right = answeredIds.filter((q) => answers[q.id] === q.correctIndex).length;
    return (
      <DoneForToday
        cardsRead={cards.length}
        correct={right}
        answered={answeredIds.length}
        onRevisit={() => {
          setDirection(-1);
          setIndex(0);
          setDone(false);
        }}
      />
    );
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const swipe = info.offset.x + info.velocity.x * 0.2;
    if (swipe < -SWIPE_THRESHOLD) go(1);
    else if (swipe > SWIPE_THRESHOLD) go(-1);
  };

  // Fill of each progress segment: completed steps of that item / steps in item.
  const segments = Array.from({ length: itemCount }, (_, item) => {
    const inItem = steps.map((s, i) => ({ s, i })).filter((x) => x.s.item === item);
    const reached = inItem.filter((x) => x.i <= index).length;
    return inItem.length ? reached / inItem.length : 0;
  });

  const nextLabel = isLast ? "Finish" : step.kind === "card" ? "Quiz" : "Next";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 gap-1.5 px-4 pt-1 pb-3" aria-label={`Step ${index + 1} of ${steps.length}`}>
        {segments.map((fill, i) => (
          <div
            key={i}
            className={cn("h-1 flex-1 overflow-hidden rounded-full bg-muted", i === cards.length && "max-w-10")}
          >
            <motion.div
              className={cn("h-full rounded-full", i === cards.length ? "bg-violet-500" : "bg-foreground")}
              initial={false}
              animate={{ width: `${fill * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        ))}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={step.key}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={blocked ? { left: 0.08, right: 0.5 } : 0.5}
            dragDirectionLock
            onDragEnd={onDragEnd}
            style={{ touchAction: "pan-y" }}
            className="absolute inset-0 overflow-y-auto overscroll-contain px-5 pb-4"
          >
            {step.kind === "card" && <LearningCard card={step.card} />}
            {step.kind === "question" && (
              <QuizQuestion
                question={step.question}
                selected={answers[step.question.id] ?? null}
                onAnswer={(i) => answer(step.question, i)}
                label={`Quiz · ${step.n} of ${(questionsByCard[step.card.id] ?? []).length} · ${step.card.title}`}
              />
            )}
            {step.kind === "review" && (
              <div className="flex flex-col gap-4">
                <QuizQuestion
                  question={step.review}
                  selected={answers[step.review.id] ?? null}
                  onAnswer={(i) => answer(step.review, i)}
                  label={
                    <span className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-400">
                      <RotateCcw className="size-3.5" /> Review · {step.n} of {step.of}
                    </span>
                  }
                />
                <CardRecap card={step.review.card} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <nav className="flex shrink-0 items-center gap-3 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          variant="outline"
          size="icon-lg"
          className="size-12 rounded-full"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label="Previous"
        >
          <ArrowLeft className="size-5" />
        </Button>
        <span className="flex-1 text-center text-sm text-muted-foreground">
          {blocked ? "Pick an answer" : step.kind === "review" ? "Review" : `Card ${step.item + 1} of ${cards.length}`}
        </span>
        <Button
          size="lg"
          className={cn("h-12 rounded-full px-6 text-base", isLast && !blocked && "bg-emerald-600 text-white hover:bg-emerald-600/90")}
          onClick={() => go(1)}
          disabled={blocked}
        >
          {nextLabel}
          {isLast ? <Check className="size-5" /> : <ArrowRight className="size-5" />}
        </Button>
      </nav>
    </div>
  );
}
