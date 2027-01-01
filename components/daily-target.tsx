"use client";

import { Target } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { formatMinutes } from "@/lib/duration";
import { FormMessage } from "./form-message";
import { ProgressBar } from "./progress-bar";
import { card, primaryButton, secondaryButton } from "./styles";
import { TextField } from "./text-field";

type DailyTargetProps = {
  /** Null while loading. */
  today: { focusedMinutes: number; targetMinutes: number | null } | null;
  /** Returns an error message, or null once saved. */
  onSave: (minutes: number) => Promise<string | null>;
  /** Shown at the bottom of the card. */
  children?: ReactNode;
};

/** Today's focus against a daily target that only this person can see. */
export function DailyTarget({ today, onSave, children }: DailyTargetProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hours = Number(new FormData(event.currentTarget).get("target_hours"));
    setIsSaving(true);
    setError(undefined);
    const failure = await onSave(Math.round(hours * 60));
    setIsSaving(false);
    if (failure) setError(failure);
    else setIsEditing(false);
  }

  const target = today?.targetMinutes ?? null;

  return (
    <section className={`${card} flex flex-col gap-3`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Target className="size-5 text-accent" aria-hidden="true" />
            Today
          </h2>
          <p className="text-muted">
            {!today
              ? "Loading…"
              : today.focusedMinutes === 0
                ? target
                  ? `Target: ${formatMinutes(target)}`
                  : "Nothing yet. How long would you like to focus?"
                : `${formatMinutes(today.focusedMinutes)}${target ? ` of ${formatMinutes(target)}` : " so far"}`}
          </p>
        </div>
        {!isEditing && (
          <button
            type="button"
            disabled={!today}
            onClick={() => setIsEditing(true)}
            className={`${secondaryButton} shrink-0`}
          >
            {target ? "Change" : "Set Target"}
          </button>
        )}
      </div>

      {today && target && (
        <ProgressBar
          label="Progress to today's target"
          value={today.focusedMinutes / target}
        />
      )}

      {isEditing && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <TextField
            name="target_hours"
            label="Daily target (hours)"
            type="number"
            inputMode="decimal"
            min={0.5}
            max={16}
            step={0.5}
            defaultValue={target ? target / 60 : 2}
            hint="Only you can see this. Saved recaps and your current timer count."
            required
          />
          <FormMessage error={error} />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className={primaryButton}
            >
              Save
            </button>
          </div>
        </form>
      )}
      {children}
    </section>
  );
}
