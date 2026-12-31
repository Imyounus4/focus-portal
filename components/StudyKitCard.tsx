"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { StudyKit } from "@/lib/study-kit";
import { Flashcards } from "./flashcards";
import { QuickQuiz } from "./quick-quiz";

const LABELS = { flashcards: "Flashcards", quiz: "Quick Quiz" };
type StudyTab = keyof typeof LABELS;

/** A recap's flashcards and quiz, on two tabs. */
export function StudyKitCard({ kit }: { kit: StudyKit }) {
  const id = useId();
  // Leaves out a tab that would be empty.
  const tabs = (["flashcards", "quiz"] as const).filter(
    (tab) => kit[tab].length > 0,
  );
  const [active, setActive] = useState<StudyTab>(tabs[0]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const next = (tabs.indexOf(active) + 1) % tabs.length;
    setActive(tabs[next]);
    event.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label="Study kit"
        onKeyDown={handleKeyDown}
        className="flex gap-1 rounded-full bg-line/40 p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`${id}-${tab}`}
            aria-selected={active === tab}
            aria-controls={`${id}-${tab}-panel`}
            tabIndex={active === tab ? 0 : -1}
            onClick={() => setActive(tab)}
            className="min-h-11 flex-1 touch-manipulation rounded-full text-sm font-bold text-muted hover:text-foreground aria-selected:bg-accent aria-selected:text-accent-ink"
          >
            {LABELS[tab]}
          </button>
        ))}
      </div>
      {/* Both stay mounted, so switching tabs keeps your place and score. */}
      {tabs.map((tab) => (
        <div
          key={tab}
          role="tabpanel"
          id={`${id}-${tab}-panel`}
          aria-labelledby={`${id}-${tab}`}
          hidden={active !== tab}
        >
          {tab === "flashcards" ? (
            <Flashcards cards={kit.flashcards} />
          ) : (
            <QuickQuiz questions={kit.quiz} />
          )}
        </div>
      ))}
    </div>
  );
}
