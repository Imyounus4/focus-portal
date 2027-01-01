import { elapsedSeconds, IDLE_TIMER, type TimerState } from "./timer";

/** Saved in this browser only. Elapsed time is always derived. */
export type SoloTimerState = TimerState & {
  /** Null for a stopwatch, or how long to count down from. */
  target_minutes: number | null;
};

export const COUNTDOWN_PRESETS = [25, 50];
export const MAX_COUNTDOWN_MINUTES = 480;

export const IDLE_SOLO_TIMER: SoloTimerState = {
  ...IDLE_TIMER,
  target_minutes: null,
};

export function isCountdownLength(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_COUNTDOWN_MINUTES
  );
}

/** Reads the saved timer. Anything damaged falls back to an idle one. */
export function parseSoloTimer(saved: string | null): SoloTimerState {
  if (!saved) return IDLE_SOLO_TIMER;
  try {
    const value = JSON.parse(saved) as Partial<SoloTimerState> | null;
    const { status, started_at, accumulated_seconds, target_minutes } =
      value ?? {};
    const isTimeValid =
      status === "running"
        ? typeof started_at === "string" &&
          !Number.isNaN(Date.parse(started_at))
        : status === "paused" || status === "stopped";
    if (
      !status ||
      !isTimeValid ||
      typeof accumulated_seconds !== "number" ||
      !Number.isInteger(accumulated_seconds) ||
      accumulated_seconds < 0
    ) {
      return IDLE_SOLO_TIMER;
    }
    return {
      status,
      started_at: started_at ?? null,
      accumulated_seconds,
      target_minutes: isCountdownLength(target_minutes) ? target_minutes : null,
    };
  } catch {
    return IDLE_SOLO_TIMER;
  }
}

/** Time focused so far. A countdown left running stops counting at its end. */
export function soloSeconds(timer: SoloTimerState, now: number): number {
  const elapsed = elapsedSeconds(timer, now);
  return timer.target_minutes
    ? Math.min(elapsed, timer.target_minutes * 60)
    : elapsed;
}

/** When a running countdown reaches its end, as a timestamp. */
export function soloEndsAt(timer: SoloTimerState): number | null {
  if (
    timer.status !== "running" ||
    !timer.started_at ||
    !timer.target_minutes
  ) {
    return null;
  }
  const secondsLeft = timer.target_minutes * 60 - timer.accumulated_seconds;
  return new Date(timer.started_at).getTime() + secondsLeft * 1000;
}
