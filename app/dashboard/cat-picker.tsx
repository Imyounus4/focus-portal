"use client";

import { Lock } from "lucide-react";
import { CatFigure } from "@/components/cat/cat-body";
import { FormMessage } from "@/components/form-message";
import { card } from "@/components/styles";
import { ACCESSORIES, COATS, type CatLook } from "@/lib/cats";

const option =
  "flex w-full touch-manipulation flex-col items-center gap-1 rounded-2xl border border-line p-2 text-sm font-bold hover:bg-line aria-pressed:border-accent aria-pressed:bg-accent/15 disabled:cursor-not-allowed disabled:hover:bg-transparent";

type CatPickerProps = {
  look: CatLook;
  /** The user's best streak in days, which unlocks accessories. */
  bestStreak: number;
  error?: string;
  onChange: (look: CatLook) => void;
};

export function CatPicker({
  look,
  bestStreak,
  error,
  onChange,
}: CatPickerProps) {
  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div>
        <h2 className="text-lg font-semibold">Your cat</h2>
        <p className="text-sm text-muted">
          It naps and plays while you focus. Everyone in your rooms sees it.
        </p>
      </div>

      <ul aria-label="Coat" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {COATS.map(({ id, label }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={look.coat === id}
              onClick={() => onChange({ ...look, coat: id })}
              className={option}
            >
              <CatFigure
                look={{ coat: id, accessory: "none" }}
                mood="awake"
                className="h-16"
              />
              {label}
            </button>
          </li>
        ))}
      </ul>

      <div>
        <h3 className="font-bold">Accessories</h3>
        <p className="text-sm text-muted">
          Unlocked by your best streak, and yours to keep.
        </p>
      </div>
      <ul
        aria-label="Accessory"
        className="grid grid-cols-3 gap-2 sm:grid-cols-6"
      >
        {ACCESSORIES.map(({ id, label, days }) => {
          const isLocked = bestStreak < days;
          return (
            <li key={id}>
              <button
                type="button"
                disabled={isLocked}
                aria-pressed={look.accessory === id}
                onClick={() => onChange({ ...look, accessory: id })}
                className={option}
              >
                <CatFigure
                  look={{ coat: look.coat, accessory: id }}
                  mood="awake"
                  className={`h-16 ${isLocked ? "opacity-45" : ""}`}
                />
                {label}
                {isLocked && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
                    <Lock className="size-3" aria-hidden="true" />
                    {days}-day streak
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <FormMessage error={error} />
    </section>
  );
}
