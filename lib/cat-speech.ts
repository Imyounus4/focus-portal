import type { SessionStatus } from "@/types/database";
import { formatMinutes } from "./duration";
import type { GroupMood } from "./group-session";

type DailySpeech = {
  focusedMinutes: number;
  /** Null when the person hasn't set one. */
  targetMinutes: number | null;
  status: SessionStatus;
  /** True for the first moments after opening the app each day. */
  isNewDay: boolean;
  hour: number;
};

function greeting(hour: number): string {
  if (hour < 5) return "Hello, night owl!";
  if (hour < 12) return "Good morning!";
  if (hour < 17) return "Good afternoon!";
  return "Good evening!";
}

/** What the cat says about today's progress. */
export function dailySpeech({
  focusedMinutes,
  targetMinutes,
  status,
  isNewDay,
  hour,
}: DailySpeech): string {
  const isRunning = status === "running";
  if (status === "paused") return "Enjoy your break. I'll keep your spot warm.";
  if (focusedMinutes === 0 && !isRunning) {
    return isNewDay ? `${greeting(hour)} Are we ready?` : "25 minutes?";
  }

  if (!targetMinutes) {
    if (focusedMinutes < 10) return "Great start. Keep going!";
    return `Well done! ${formatMinutes(focusedMinutes)} so far today.`;
  }
  const progress = focusedMinutes / targetMinutes;
  if (progress >= 1) return "Well done! You reached today's target!";
  if (progress >= 0.75) {
    const left = Math.max(1, Math.round(targetMinutes - focusedMinutes));
    return `So close! Only ${formatMinutes(left)} to go.`;
  }
  if (progress >= 0.5) return "Over halfway. You can do this!";
  if (progress >= 0.25) return "Well done! Keep it going.";
  return isRunning
    ? "Great start. Keep going!"
    : "Nice start. 25 more minutes?";
}

/** What the shared cat says, or null to talk about today's progress instead. */
export function groupSpeech(mood: GroupMood): string | null {
  switch (mood) {
    case "waiting":
      return "Who's joining? Are we ready?";
    case "worried":
      return "Someone's on a break. Back soon?";
    // Doesn't say who, so nobody gets singled out.
    case "sad":
      return "Not everyone stayed with us…";
    case "happy":
      return "We all made it! Well done!";
    case "sleeping":
      return null;
  }
}
