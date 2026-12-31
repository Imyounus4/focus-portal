import type { SessionStatus } from "@/types/database";
import { personNumber } from "./cats";
import type { GroupMood, ParticipantState } from "./group-session";

/**
 * How a cat can look. Nothing here depends on the graphics mode.
 * The cat never leaves: when someone finishes early it is "sad", with 💔.
 */
export type CatMood =
  "asleep" | "working" | "play" | "awake" | "happy" | "worried" | "sad";

const FOCUS_MOODS: CatMood[] = ["asleep", "working", "play"];
const MOOD_MINUTES = 3;

/**
 * A cat naps, keeps watch and plays in turns while its person focuses, and sits up the rest
 * of the time. It depends only on the clock, so everyone sees the same thing.
 */
export function restingMood(
  status: SessionStatus,
  userId: string,
  now: number,
): CatMood {
  if (status !== "running") return "awake";
  const turn = Math.floor(now / (MOOD_MINUTES * 60_000)) + personNumber(userId);
  return FOCUS_MOODS[turn % FOCUS_MOODS.length];
}

export const GROUP_MOODS: Record<GroupMood, CatMood> = {
  waiting: "awake",
  sleeping: "asleep",
  worried: "worried",
  sad: "sad",
  happy: "happy",
};

/** A member's own cat during an "each their own" session, or null for no change. */
export function soloMood(state: ParticipantState): CatMood | null {
  if (state === "left" || state === "over-break") return "sad";
  if (state === "done") return "happy";
  return state === "on-break" ? "worried" : null;
}
