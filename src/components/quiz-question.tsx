"use client";

import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuizQuestion as Question } from "@/lib/srs";

type Props = {
  question: Question;
  /** Selected option if already answered (shows the result, locks the options). */
  selected: number | null;
  onAnswer: (index: number) => void;
  label?: React.ReactNode;
};

const LETTERS = ["A", "B", "C", "D"];

export function QuizQuestion({ question, selected, onAnswer, label }: Props) {
  const answered = selected !== null;
  const correct = answered && selected === question.correctIndex;

  return (
    <div className="flex flex-col gap-5">
      {label && <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</div>}
      <h2 className="text-xl leading-snug font-semibold text-balance">{question.prompt}</h2>

      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Answer options">
        {question.options.map((option, i) => {
          const isCorrect = i === question.correctIndex;
          const isSelected = i === selected;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={answered}
              onClick={() => onAnswer(i)}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-[0.975rem] leading-snug transition-colors",
                !answered && "border-border hover:border-foreground/30 hover:bg-muted active:scale-[0.99]",
                answered && isCorrect && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                answered && isSelected && !isCorrect && "border-red-500 bg-red-50 dark:bg-red-950/50",
                answered && !isCorrect && !isSelected && "border-border opacity-50",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  answered && isCorrect && "border-emerald-500 bg-emerald-500 text-white",
                  answered && isSelected && !isCorrect && "border-red-500 bg-red-500 text-white",
                )}
              >
                {answered && isCorrect ? (
                  <Check className="size-4" />
                ) : answered && isSelected ? (
                  <X className="size-4" />
                ) : (
                  LETTERS[i]
                )}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-xl px-4 py-3",
            correct ? "bg-emerald-50 dark:bg-emerald-950/40" : "bg-red-50 dark:bg-red-950/40",
          )}
          role="status"
        >
          <p className={cn("mb-1 text-sm font-semibold", correct ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
            {correct ? "Correct!" : "Not quite. This one will come back for review."}
          </p>
          <p className="text-[0.95rem] leading-snug text-foreground/90">{question.explanation}</p>
        </motion.div>
      )}
    </div>
  );
}
