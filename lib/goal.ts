import type { Goal } from "@/types/database";

export type GoalDetails = Pick<Goal, "title" | "target_date" | "started_at">;

export const MAX_GOAL_LENGTH = 120;

const ONE_DAY = 24 * 60 * 60 * 1000;

/** The day in the browser's time zone, as YYYY-MM-DD. */
export function localDate(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Whether this is a real YYYY-MM-DD date, so not 30 February. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
  );
}

/** Whole calendar days between two YYYY-MM-DD dates. Both parse as UTC, so
 * clock changes don't matter. */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / ONE_DAY);
}

const countDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

/** How long is left until the goal, and how long ago it was set. */
export function goalTimes(
  goal: GoalDetails,
  now: number,
): { remaining: string; started: string } {
  const today = localDate(now);
  const daysLeft = daysBetween(today, goal.target_date);
  const daysIn = daysBetween(localDate(Date.parse(goal.started_at)), today);
  return {
    remaining:
      daysLeft > 0
        ? `${countDays(daysLeft)} left`
        : daysLeft === 0
          ? "Today's the day"
          : `${countDays(-daysLeft)} past`,
    started: daysIn > 0 ? `${countDays(daysIn)} ago` : "Today",
  };
}

export function formatGoalDate(date: string): string {
  return new Date(date).toLocaleDateString("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
