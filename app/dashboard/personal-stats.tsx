"use client";

import { Flame } from "lucide-react";
import { Stat } from "@/components/stat";
import { card } from "@/components/styles";
import { useNow } from "@/hooks/use-now";
import { calculateStreak, weeklyMinutes, type RecapStat } from "@/utils/stats";

const ONE_MINUTE = 60_000;

type PersonalStatsProps = {
  recaps: RecapStat[] | null;
  totalSessions: number | null;
};

/** Runs in the browser so days follow the user's time zone, not the server's. */
export function PersonalStats({ recaps, totalSessions }: PersonalStatsProps) {
  const now = useNow(ONE_MINUTE);

  if (!recaps || totalSessions === null) {
    return (
      <p role="alert" className="text-danger">
        Couldn&apos;t load your stats. Refresh to try again.
      </p>
    );
  }

  const date = new Date(now);
  const isReady = now > 0;
  const streak = isReady
    ? calculateStreak(
        recaps.map((recap) => recap.created_at),
        date,
      )
    : null;

  return (
    <dl
      aria-label="Your stats"
      className={`${card} grid grid-cols-3 gap-3 sm:gap-6`}
    >
      <Stat label="Current streak">
        <span className="inline-flex items-center gap-1.5">
          <Flame
            className={`size-5 ${streak ? "fill-accent/30 text-accent" : "text-muted"}`}
            aria-hidden="true"
          />
          {streak === null ? "–" : `${streak} ${streak === 1 ? "day" : "days"}`}
        </span>
      </Stat>
      <Stat label="Last 7 days">
        {isReady
          ? `${weeklyMinutes(recaps, date).toLocaleString("en")} min`
          : "–"}
      </Stat>
      <Stat label="Total sessions">{totalSessions.toLocaleString("en")}</Stat>
    </dl>
  );
}
