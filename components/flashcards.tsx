"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Flashcard } from "@/lib/study-kit";
import { secondaryButton } from "./styles";

const face =
  "col-start-1 row-start-1 flex flex-col items-center justify-center gap-2 rounded-2xl border border-line p-5 text-center backface-hidden wrap-anywhere";

/** Tap a card to see its answer. */
export function Flashcards({ cards }: { cards: Flashcard[] }) {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const { front, back } = cards[index];

  function move(step: number) {
    setIndex(index + step);
    setIsFlipped(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        // A new card starts on its front, without spinning past the answer.
        key={index}
        type="button"
        aria-live="polite"
        onClick={() => setIsFlipped(!isFlipped)}
        className="touch-manipulation rounded-2xl perspective-distant"
      >
        <span
          className={`flip-card grid min-h-44 transition-transform duration-500 transform-3d motion-reduce:transition-none ${isFlipped ? "rotate-y-180" : ""}`}
        >
          <span className={`${face} bg-line/40`} aria-hidden={isFlipped}>
            <span className="text-lg font-bold">{front}</span>
            <span className="text-sm text-muted">Tap to see the answer</span>
          </span>
          <span
            className={`${face} rotate-y-180 bg-accent/20`}
            aria-hidden={!isFlipped}
          >
            <span className="font-semibold">{back}</span>
          </span>
        </span>
      </button>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => move(-1)}
          className={`${secondaryButton} px-4!`}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
          Prev
        </button>
        <span className="text-sm font-semibold text-muted tabular-nums">
          {index + 1} / {cards.length}
        </span>
        <button
          type="button"
          disabled={index === cards.length - 1}
          onClick={() => move(1)}
          className={`${secondaryButton} px-4!`}
        >
          Next
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
