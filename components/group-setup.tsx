"use client";

import { useState, type FormEvent } from "react";
import { BREAK_LIMITS, GOAL_LIMITS } from "@/lib/group-session";
import type { GroupMode, GroupSession } from "@/types/database";
import { FormMessage } from "./form-message";
import { primaryButton } from "./styles";
import { TextField } from "./text-field";

const MODES: { id: GroupMode; label: string; body: string }[] = [
  {
    id: "together",
    label: "All together",
    body: "One shared cat. If anyone finishes early, it's sad for everyone.",
  },
  {
    id: "solo",
    label: "Each their own",
    body: "Finishing early only makes that person's own cat sad.",
  },
];

export type GroupSettings = {
  mode: GroupMode;
  goalMinutes: number;
  breakMinutes: number;
};

type GroupSetupProps = {
  /** The last session's settings, if the room has had one. */
  previous: GroupSession | null;
  /** Returns an error message, or null once started. */
  onStart: (settings: GroupSettings) => Promise<string | null>;
};

export function GroupSetup({ previous, onStart }: GroupSetupProps) {
  const [error, setError] = useState<string>();
  const [isStarting, setIsStarting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsStarting(true);
    setError(undefined);
    const failure = await onStart({
      mode: form.get("mode") === "solo" ? "solo" : "together",
      goalMinutes: Number(form.get("goal")),
      breakMinutes: Number(form.get("break")),
    });
    setIsStarting(false);
    if (failure) setError(failure);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          If someone finishes early
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map(({ id, label, body }) => (
            <label
              key={id}
              className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 has-checked:border-accent has-checked:bg-accent/10 has-focus-visible:outline-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="mode"
                value={id}
                defaultChecked={(previous?.mode ?? "together") === id}
                className="mt-1 size-5 shrink-0 accent-accent"
              />
              <span>
                <span className="block font-bold">{label}</span>
                <span className="block text-sm text-muted">{body}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          name="goal"
          label="Focus goal (min)"
          type="number"
          inputMode="numeric"
          min={GOAL_LIMITS.min}
          max={GOAL_LIMITS.max}
          defaultValue={previous?.goal_minutes ?? 50}
          required
        />
        <TextField
          name="break"
          label="Break each (min)"
          type="number"
          inputMode="numeric"
          min={BREAK_LIMITS.min}
          max={BREAK_LIMITS.max}
          defaultValue={previous?.break_minutes ?? 5}
          required
        />
      </div>
      <p className="text-sm text-muted">
        Each person can split their break time up. Going over it makes the cat
        sad too, until they reach the goal.
      </p>
      <FormMessage error={error} />
      <button
        type="submit"
        disabled={isStarting}
        aria-busy={isStarting}
        className={primaryButton}
      >
        {isStarting ? "Starting…" : "Start Group Session"}
      </button>
    </form>
  );
}
