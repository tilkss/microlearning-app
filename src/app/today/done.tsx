"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { InstallPrompt } from "@/components/install-prompt";

export function DoneForToday({
  cardsRead,
  correct,
  answered,
  onRevisit,
}: {
  cardsRead: number;
  correct: number;
  answered: number;
  onRevisit?: () => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className="flex flex-1 flex-col items-center justify-center gap-6 px-8 pb-[env(safe-area-inset-bottom)] text-center"
    >
      <div className="flex size-20 items-center justify-center rounded-full bg-emerald-100 text-4xl dark:bg-emerald-950">
        🌱
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">Done for today</h2>
        <p className="text-balance text-muted-foreground">
          You read {cardsRead} {cardsRead === 1 ? "card" : "cards"}
          {answered > 0 && (
            <>
              {" "}
              and got <span className="font-semibold text-foreground">{correct} of {answered}</span> questions
              right
            </>
          )}
          . No endless scroll. A fresh set will be waiting tomorrow.
        </p>
      </div>
      <div className="flex flex-col items-center gap-2">
        {onRevisit && (
          <Button variant="outline" className="rounded-full px-5" onClick={onRevisit}>
            Look back at today&apos;s cards
          </Button>
        )}
        <Link href="/review" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Anything else due? Open Review
        </Link>
      </div>
      <div className="w-full max-w-xs">
        <InstallPrompt compact />
      </div>
    </motion.section>
  );
}
