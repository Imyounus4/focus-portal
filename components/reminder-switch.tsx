"use client";

import { useEffect, useState } from "react";
import { canInstallFromSafari } from "@/lib/install-hint";
import {
  reminderStatus,
  turnOffReminders,
  turnOnReminders,
  type ReminderStatus,
} from "@/lib/reminders";

const HINTS: Record<Exclude<ReminderStatus, "hidden">, string> = {
  on: "On for this device. You'll hear from us only when cards are ready.",
  off: "A nudge once a day, only when cards are ready.",
  blocked:
    "Notifications are turned off for this app. Allow them in your device's settings first.",
  "needs-install":
    "Add the app to your Home Screen first: tap Share, then Add to Home Screen.",
};

/** A settings row. Shows nothing where reminders can't be offered. */
export function ReminderSwitch() {
  const [status, setStatus] = useState<ReminderStatus>("hidden");
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isOver = false;
    reminderStatus(canInstallFromSafari())
      .then((next) => !isOver && setStatus(next))
      .catch((error) => console.error("Could not check reminders:", error));
    return () => {
      isOver = true;
    };
  }, []);

  if (status === "hidden") return null;

  async function toggle() {
    setIsBusy(true);
    setHasFailed(false);
    try {
      setStatus(
        await (status === "on" ? turnOffReminders() : turnOnReminders()),
      );
    } catch (error) {
      console.error("Could not change reminders:", error);
      setHasFailed(true);
    }
    setIsBusy(false);
  }

  return (
    <div className="border-b border-line pb-4">
      <button
        type="button"
        role="switch"
        aria-checked={status === "on"}
        aria-describedby="reminder-hint"
        disabled={isBusy || status === "blocked" || status === "needs-install"}
        onClick={() => void toggle()}
        className="group flex min-h-12 w-full touch-manipulation items-center justify-between gap-4 text-left font-semibold disabled:opacity-60"
      >
        Daily reminder
        <span
          aria-hidden="true"
          className="flex h-8 w-14 shrink-0 items-center rounded-full border border-line bg-line/40 p-1 group-aria-checked:justify-end group-aria-checked:bg-accent"
        >
          <span className="size-6 rounded-full bg-foreground group-aria-checked:bg-accent-ink" />
        </span>
      </button>
      <p
        id="reminder-hint"
        role={hasFailed ? "alert" : undefined}
        className={`text-sm ${hasFailed ? "text-danger" : "text-muted"}`}
      >
        {hasFailed
          ? "That didn't work. Check your connection and try again."
          : HINTS[status]}
      </p>
    </div>
  );
}
