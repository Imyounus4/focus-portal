"use client";

import { useState } from "react";
import {
  COUNTDOWN_PRESETS,
  isCountdownLength,
  MAX_COUNTDOWN_MINUTES,
} from "@/lib/solo-timer";
import { TextField } from "./text-field";

const option =
  "min-h-12 touch-manipulation rounded-full border border-line px-3 text-sm font-bold hover:bg-line aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-ink";

type SoloLengthProps = {
  /** Null for a stopwatch. */
  target: number | null;
  onChange: (minutes: number | null) => void;
};

/** Stopwatch, a preset countdown, or any number of minutes. */
export function SoloLength({ target, onChange }: SoloLengthProps) {
  const isPreset = target !== null && COUNTDOWN_PRESETS.includes(target);
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const isCustom = target !== null && (isCustomOpen || !isPreset);
  // What is being typed, which may not be a usable number yet.
  const [draft, setDraft] = useState<string | null>(null);

  function choose(minutes: number | null) {
    setIsCustomOpen(false);
    onChange(minutes);
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div
        role="group"
        aria-label="Timer type"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        <button
          type="button"
          aria-pressed={target === null}
          onClick={() => choose(null)}
          className={option}
        >
          Stopwatch
        </button>
        {COUNTDOWN_PRESETS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            aria-pressed={target === minutes && !isCustom}
            onClick={() => choose(minutes)}
            className={option}
          >
            {minutes} min
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isCustom}
          onClick={() => {
            setIsCustomOpen(true);
            if (target === null) onChange(COUNTDOWN_PRESETS[0]);
          }}
          className={option}
        >
          Custom
        </button>
      </div>
      {isCustom && (
        <TextField
          name="custom_minutes"
          label="Minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_COUNTDOWN_MINUTES}
          value={draft ?? target}
          onChange={(event) => {
            setDraft(event.target.value);
            const minutes = Number(event.target.value);
            if (isCountdownLength(minutes)) onChange(minutes);
          }}
          onBlur={() => setDraft(null)}
          hint={`From 1 to ${MAX_COUNTDOWN_MINUTES} minutes.`}
        />
      )}
    </div>
  );
}
