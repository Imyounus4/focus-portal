import type { FocusSession } from "@/types/database";

/** The only timer values that are ever stored or sent. Elapsed time is derived. */
export type TimerState = Pick<
  FocusSession,
  "status" | "started_at" | "accumulated_seconds"
>;

export const IDLE_TIMER: TimerState = {
  status: "stopped",
  started_at: null,
  accumulated_seconds: 0,
};

export function elapsedSeconds(timer: TimerState, now: number): number {
  if (timer.status !== "running" || !timer.started_at) {
    return timer.accumulated_seconds;
  }
  const startedAt = new Date(timer.started_at).getTime();
  return (
    timer.accumulated_seconds +
    Math.max(0, Math.floor((now - startedAt) / 1000))
  );
}

/** Formats as MM:SS, or HH:MM:SS from one hour up. */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = hours > 0 ? [hours, minutes, seconds] : [minutes, seconds];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}
