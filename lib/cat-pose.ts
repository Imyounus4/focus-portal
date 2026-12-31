import type { CatPose } from "@/components/cat/cat-body";
import type { SessionStatus } from "@/types/database";
import { personNumber } from "./cats";
import type { GroupMood, ParticipantState } from "./group-session";

const POSE_MINUTES = 3;

/**
 * A cat naps and plays in turns while its person focuses, and sits up the rest
 * of the time. It depends only on the clock, so everyone sees the same thing.
 */
export function restingPose(
  status: SessionStatus,
  userId: string,
  now: number,
): CatPose {
  if (status !== "running") return "awake";
  const turn = Math.floor(now / (POSE_MINUTES * 60_000)) + personNumber(userId);
  return turn % 2 === 0 ? "sleep" : "play";
}

export const GROUP_POSES: Record<GroupMood, CatPose> = {
  waiting: "awake",
  sleeping: "sleep",
  worried: "worried",
  sad: "sad",
  happy: "happy",
};

/** A member's own cat during an "each their own" session, or null for no change. */
export function soloPose(state: ParticipantState): CatPose | null {
  if (state === "left" || state === "over-break") return "sad";
  if (state === "done") return "happy";
  return state === "on-break" ? "worried" : null;
}
