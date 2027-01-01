"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  IDLE_SOLO_TIMER,
  parseSoloTimer,
  soloSeconds,
  type SoloTimerState,
} from "@/lib/solo-timer";

const STORAGE_KEY = "solo_timer_state";
const listeners = new Set<() => void>();
/** Used when this browser won't store anything, so the timer still works. */
let unsaved: string | null = null;

function read(): string | null {
  if (unsaved) return unsaved;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function write(timer: SoloTimerState) {
  const value = JSON.stringify(timer);
  try {
    localStorage.setItem(STORAGE_KEY, value);
    unsaved = null;
  } catch {
    unsaved = value;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** A timer that needs no account. It survives refreshes and closing the tab. */
export function useSoloTimer() {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const timer = useMemo(() => parseSoloTimer(saved), [saved]);

  return {
    timer,
    start: () =>
      write({
        ...timer,
        status: "running",
        started_at: new Date().toISOString(),
      }),
    pause: () =>
      write({
        ...timer,
        status: "paused",
        started_at: null,
        accumulated_seconds: soloSeconds(timer, Date.now()),
      }),
    /** Only once a countdown has ended. */
    startBreak: () =>
      write({
        ...timer,
        status: "paused",
        started_at: null,
        accumulated_seconds: soloSeconds(timer, Date.now()),
        break_started_at: new Date().toISOString(),
      }),
    startNextRound: () =>
      write({
        ...timer,
        status: "running",
        started_at: new Date().toISOString(),
        accumulated_seconds: 0,
        banked_seconds: timer.banked_seconds + timer.accumulated_seconds,
        round: timer.round + 1,
        break_started_at: null,
      }),
    setNote: (note: string) => write({ ...timer, note }),
    /** Keeps the chosen length for next time. */
    reset: () =>
      write({ ...IDLE_SOLO_TIMER, target_minutes: timer.target_minutes }),
    setTarget: (minutes: number | null) =>
      write({
        ...IDLE_SOLO_TIMER,
        target_minutes: minutes,
        note: timer.note,
      }),
  };
}
