"use client";

import { useMemo } from "react";
import { useNow } from "@/hooks/use-now";
import { useRoomRecapStats } from "@/hooks/use-room-recap-stats";
import {
  buildWeeklyLeaderboard,
  calculateStreak,
  weeklyMinutes,
} from "@/utils/stats";
import { LeaderboardRow } from "./leaderboard-row";
import { Stat } from "./stat";
import { StreakBadge } from "./streak-badge";
import { card, secondaryButton } from "./styles";

const ONE_MINUTE = 60_000;

type RoomLeaderboardProps = { roomId: string; currentUserId: string };

export function RoomLeaderboard({
  roomId,
  currentUserId,
}: RoomLeaderboardProps) {
  const { recaps, hasError, reload } = useRoomRecapStats(roomId);
  // Refreshing each minute rolls streaks over at midnight.
  const now = useNow(ONE_MINUTE);

  const stats = useMemo(() => {
    if (!recaps) return null;
    const date = new Date(now);
    const all = Object.values(recaps);
    const mine = all.filter((recap) => recap.user_id === currentUserId);
    return {
      streak: calculateStreak(
        mine.map((recap) => recap.created_at),
        date,
      ),
      minutes: weeklyMinutes(mine, date),
      leaderboard: buildWeeklyLeaderboard(all, date),
    };
  }, [recaps, now, currentUserId]);

  if (!stats) {
    if (!hasError) return <p className="text-muted">Loading leaderboard…</p>;
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-danger">
          Couldn&apos;t load the leaderboard.
        </p>
        <button
          type="button"
          onClick={() => void reload()}
          className={secondaryButton}
        >
          Try Again
        </button>
      </div>
    );
  }

  const { streak, minutes, leaderboard } = stats;

  return (
    <div className="flex flex-col gap-4">
      <dl className={`${card} grid grid-cols-2 gap-4`}>
        <Stat label="Your streak in this room">
          <StreakBadge streak={streak} />
        </Stat>
        <Stat label="Your last 7 days">{minutes.toLocaleString("en")} min</Stat>
      </dl>

      <section className={card}>
        <h2 className="text-lg font-semibold">Weekly leaderboard</h2>
        <p className="text-sm text-muted">
          Minutes from saved recaps in the last 7 days.
        </p>
        {leaderboard.length === 0 ? (
          <p className="pt-4 text-muted">
            Nobody is on the board yet. Finish a session and save a recap to take
            the lead.
          </p>
        ) : (
          <ol className="divide-y divide-line">
            {leaderboard.map((entry, index) => (
              <LeaderboardRow
                key={entry.userId}
                entry={entry}
                rank={index + 1}
                leaderMinutes={leaderboard[0].minutes}
                isCurrentUser={entry.userId === currentUserId}
              />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
