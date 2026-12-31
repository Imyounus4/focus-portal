import type { Recap } from "@/types/database";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type RecapStat = Pick<Recap, "created_at" | "duration_minutes">;

export type LeaderboardRecap = RecapStat &
  Pick<Recap, "user_id"> & { display_name: string };

export type LeaderboardEntry = {
  userId: string;
  displayName: string;
  minutes: number;
  sessions: number;
  streak: number;
};

/** YYYY-MM-DD in the local time zone of wherever this runs. */
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Steps by calendar date, since days aren't 24 hours when clocks change. */
function daysBefore(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);
}

/**
 * Consecutive days with a recap, ending today, or yesterday if today has none
 * yet. Days are local, so call this in the browser: a server would use UTC.
 */
export function calculateStreak(
  recapDates: string[],
  now: Date = new Date(),
): number {
  const activeDays = new Set(
    recapDates.map((date) => localDay(new Date(date))),
  );
  const endsToday = activeDays.has(localDay(now));
  const offset = endsToday ? 0 : 1;

  let streak = 0;
  while (activeDays.has(localDay(daysBefore(now, streak + offset)))) {
    streak += 1;
  }
  return streak;
}

/** The longest run of consecutive days with a recap. */
export function bestStreak(recapDates: string[]): number {
  const activeDays = new Set(
    recapDates.map((date) => localDay(new Date(date))),
  );
  let best = 0;
  for (const recapDate of recapDates) {
    const date = new Date(recapDate);
    // Only count forwards from the first day of a run.
    if (activeDays.has(localDay(daysBefore(date, 1)))) continue;
    let length = 1;
    while (activeDays.has(localDay(daysBefore(date, -length)))) length += 1;
    best = Math.max(best, length);
  }
  return best;
}

/** Minutes from recaps saved since local midnight. */
export function minutesToday(recaps: RecapStat[], now: Date): number {
  const today = localDay(now);
  return recaps
    .filter((recap) => localDay(new Date(recap.created_at)) === today)
    .reduce((total, recap) => total + recap.duration_minutes, 0);
}

function isThisWeek(recap: RecapStat, now: Date): boolean {
  return now.getTime() - Date.parse(recap.created_at) < WEEK_MS;
}

/** Total minutes over the last 7 days. */
export function weeklyMinutes(
  recaps: RecapStat[],
  now: Date = new Date(),
): number {
  return recaps
    .filter((recap) => isThisWeek(recap, now))
    .reduce((total, recap) => total + recap.duration_minutes, 0);
}

/**
 * Ranks everyone with a recap in the last 7 days, most minutes first. Pass older
 * recaps too: they don't count towards minutes, but streaks need them.
 */
export function buildWeeklyLeaderboard(
  recaps: LeaderboardRecap[],
  now: Date = new Date(),
): LeaderboardEntry[] {
  const byUser = new Map<string, LeaderboardRecap[]>();
  for (const recap of recaps) {
    const existing = byUser.get(recap.user_id);
    if (existing) existing.push(recap);
    else byUser.set(recap.user_id, [recap]);
  }

  return [...byUser]
    .map(([userId, userRecaps]) => ({
      userId,
      displayName: userRecaps[0].display_name,
      minutes: weeklyMinutes(userRecaps, now),
      sessions: userRecaps.filter((recap) => isThisWeek(recap, now)).length,
      streak: calculateStreak(
        userRecaps.map((recap) => recap.created_at),
        now,
      ),
    }))
    .filter((entry) => entry.sessions > 0)
    .sort(
      (a, b) =>
        b.minutes - a.minutes ||
        b.sessions - a.sessions ||
        a.displayName.localeCompare(b.displayName),
    );
}
