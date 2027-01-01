"use client";

import { useState } from "react";
import {
  COUNTDOWN_PRESETS,
  isCountdownLength,
  MAX_COUNTDOWN_MINUTES,
} from "@/lib/solo-timer";
import { TextField } from "./text-field";

const option =
  "min-h-11 touch-manipulation rounded-full px-2 text-sm font-bold whitespace-nowrap text-muted hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-ink";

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
        className="grid grid-cols-[auto_1fr_1fr_auto] gap-1 rounded-full border border-line p-1"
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
            {minutes}
            <span className="max-[359px]:sr-only"> min</span>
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
