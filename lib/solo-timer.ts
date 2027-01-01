import { elapsedSeconds, IDLE_TIMER, type TimerState } from "./timer";

/** Saved in this browser only. Elapsed time is always derived. */
export type SoloTimerState = TimerState & {
  /** Null for a stopwatch, or how long to count down from. */
  target_minutes: number | null;
  /** What they said they would work on. It starts off the note at the end. */
  note: string;
  /** Starts at 1. Only countdowns have more. */
  round: number;
  /** Focus time from earlier rounds. */
  banked_seconds: number;
  /** Set while on a break between rounds. */
  break_started_at: string | null;
};

export const COUNTDOWN_PRESETS = [25, 50];
export const MAX_COUNTDOWN_MINUTES = 480;
export const MAX_SOLO_NOTE_LENGTH = 120;

export const IDLE_SOLO_TIMER: SoloTimerState = {
  ...IDLE_TIMER,
  target_minutes: null,
  note: "",
  round: 1,
  banked_seconds: 0,
  break_started_at: null,
};

export function isCountdownLength(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_COUNTDOWN_MINUTES
  );
}

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const isTime = (value: unknown): value is string =>
  typeof value === "string" && !Number.isNaN(Date.parse(value));

/** Reads the saved timer. Anything damaged falls back to an idle one. */
export function parseSoloTimer(saved: string | null): SoloTimerState {
  if (!saved) return IDLE_SOLO_TIMER;
  try {
    const value = JSON.parse(saved) as Partial<SoloTimerState> | null;
    const { status, started_at, accumulated_seconds, target_minutes } =
      value ?? {};
    const { note, round, banked_seconds, break_started_at } = value ?? {};
    const isTimeValid =
      status === "running"
        ? isTime(started_at)
        : status === "paused" || status === "stopped";
    if (!status || !isTimeValid || !isCount(accumulated_seconds)) {
      return IDLE_SOLO_TIMER;
    }
    return {
      status,
      started_at: started_at ?? null,
      accumulated_seconds,
      target_minutes: isCountdownLength(target_minutes) ? target_minutes : null,
      // Missing from timers saved by older versions.
      note: typeof note === "string" ? note.slice(0, MAX_SOLO_NOTE_LENGTH) : "",
      round: isCount(round) && round > 0 ? round : 1,
      banked_seconds: isCount(banked_seconds) ? banked_seconds : 0,
      break_started_at: isTime(break_started_at) ? break_started_at : null,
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

/** Longer sessions earn a longer break. */
export const breakMinutes = (target: number) => (target <= 30 ? 5 : 10);

/** When the break between rounds ends, as a timestamp, or null if not on one. */
export function breakEndsAt(timer: SoloTimerState): number | null {
  if (!timer.break_started_at || !timer.target_minutes) return null;
  return (
    Date.parse(timer.break_started_at) +
    breakMinutes(timer.target_minutes) * 60_000
  );
}
