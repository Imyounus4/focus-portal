import type { GroupParticipant, GroupSession } from "@/types/database";
import { elapsedSeconds, type TimerState } from "./timer";

export const GOAL_LIMITS = { min: 5, max: 240 };
export const BREAK_LIMITS = { min: 0, max: 60 };

/** Where one person stands in a group session. */
export type ParticipantState =
  | "focusing"
  | "on-break"
  /** Used more break time than the host allows. Reaching the goal fixes it. */
  | "over-break"
  | "done"
  | "left";

export type GroupMood = "waiting" | "sleeping" | "worried" | "sad" | "happy";

export function focusedSeconds(
  participant: GroupParticipant,
  timer: TimerState,
  now: number,
): number {
  return Math.max(0, elapsedSeconds(timer, now) - participant.base_seconds);
}

export function breakSecondsUsed(
  participant: GroupParticipant,
  now: number,
): number {
  const current = participant.paused_at
    ? Math.max(0, (now - Date.parse(participant.paused_at)) / 1000)
    : 0;
  return participant.break_seconds + Math.floor(current);
}

export function participantState(
  session: GroupSession,
  participant: GroupParticipant,
  timer: TimerState,
  now: number,
): ParticipantState {
  if (participant.outcome === "done") return "done";
  if (participant.outcome !== "active") return "left";
  if (focusedSeconds(participant, timer, now) >= session.goal_minutes * 60) {
    return "done";
  }
  if (breakSecondsUsed(participant, now) > session.break_minutes * 60) {
    return "over-break";
  }
  return timer.status === "running" ? "focusing" : "on-break";
}

/** How the shared cat feels about everyone who joined. */
export function groupMood(states: ParticipantState[]): GroupMood {
  if (states.length === 0) return "waiting";
  if (states.some((state) => state === "left" || state === "over-break")) {
    return "sad";
  }
  if (states.every((state) => state === "done")) return "happy";
  return states.includes("on-break") ? "worried" : "sleeping";
}
