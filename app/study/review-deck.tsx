"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/form-message";
import { card, primaryButton, secondaryButton } from "@/components/styles";
import { BATCH_SIZE, type ReviewCard } from "@/lib/review";

type ReviewDeckProps = {
  /** Null until the browser's date is known. */
  due: ReviewCard[] | null;
  /** Returns whether it was saved. */
  onReview: (card: ReviewCard, isRemembered: boolean) => Promise<boolean>;
};

const countCards = (count: number) =>
  `${count} ${count === 1 ? "card" : "cards"}`;

/** A few flashcards at a time. Remembered ones come back later and later. */
export function ReviewDeck({ due, onReview }: ReviewDeckProps) {
  // Fixed once started, so cards don't move as they are reviewed.
  const [batch, setBatch] = useState<ReviewCard[]>([]);
  const [index, setIndex] = useState(0);
  const [remembered, setRemembered] = useState(0);
  const [isAnswerShown, setIsAnswerShown] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();

  const current = batch[index];

  function startBatch() {
    setBatch(due?.slice(0, BATCH_SIZE) ?? []);
    setIndex(0);
    setRemembered(0);
    setIsAnswerShown(false);
  }

  async function answer(isRemembered: boolean) {
    setIsSaving(true);
    setError(undefined);
    const isSaved = await onReview(current, isRemembered);
    setIsSaving(false);
    if (!isSaved) {
      setError("Couldn't save that. Check your connection and try again.");
      return;
    }
    if (isRemembered) setRemembered(remembered + 1);
    setIndex(index + 1);
    setIsAnswerShown(false);
  }

  if (!current) {
    const isFinished = batch.length > 0;
    const count = due?.length ?? 0;
    return (
      <section className={`${card} flex flex-col gap-4`}>
        <div role="status">
          <h2 className="text-lg font-semibold">
            {isFinished
              ? `You remembered ${remembered} of ${batch.length}`
              : "Today's review"}
          </h2>
          <p className="text-muted">
            {!due
              ? "Loading…"
              : count > 0
                ? `${countCards(count)} ready${isFinished ? " if you'd like more" : ""}.`
                : "All done for today. Well done!"}
          </p>
        </div>
        {count > 0 && (
          <button
            type="button"
            onClick={startBatch}
            className={isFinished ? secondaryButton : primaryButton}
          >
            Review {countCards(Math.min(count, BATCH_SIZE))}
          </button>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Today's review"
      className={`${card} flex flex-col gap-4`}
    >
      <div className="flex justify-between gap-3 text-sm font-semibold text-muted">
        <span className="min-w-0 truncate">{current.topic}</span>
        <span className="tabular-nums">
          {index + 1} / {batch.length}
        </span>
      </div>
      <div
        aria-live="polite"
        className="flex min-h-40 flex-col items-center justify-center gap-4 text-center wrap-anywhere"
      >
        <p className="text-xl font-bold">{current.front}</p>
        {isAnswerShown && (
          <p className="border-t border-line pt-4">{current.back}</p>
        )}
      </div>
      <FormMessage error={error} />
      {isAnswerShown ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void answer(false)}
            className={`${secondaryButton} min-h-14`}
          >
            <RotateCcw className="size-5" aria-hidden="true" />
            Not Yet
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void answer(true)}
            className={`${primaryButton} min-h-14`}
          >
            <Check className="size-5" aria-hidden="true" />
            Got It
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsAnswerShown(true)}
          className={`${primaryButton} min-h-14`}
        >
          Show Answer
        </button>
      )}
    </section>
  );
}
