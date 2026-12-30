import type { LeaderboardEntry } from "@/utils/stats";
import { StreakBadge } from "./streak-badge";

const MEDALS = [
  "bg-accent text-accent-ink",
  "bg-[#c9d0da] text-accent-ink",
  "bg-[#d99a6c] text-accent-ink",
];

type LeaderboardRowProps = {
  entry: LeaderboardEntry;
  rank: number;
  leaderMinutes: number;
  isCurrentUser: boolean;
};

export function LeaderboardRow({
  entry,
  rank,
  leaderMinutes,
  isCurrentUser,
}: LeaderboardRowProps) {
  const { displayName, minutes, sessions, streak } = entry;
  const percent = leaderMinutes > 0 ? (minutes / leaderMinutes) * 100 : 0;

  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ${MEDALS[rank - 1] ?? "bg-line"}`}
        >
          #{rank}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            {displayName}
            {isCurrentUser && " (you)"}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <span>
              {sessions} {sessions === 1 ? "session" : "sessions"}
            </span>
            <StreakBadge streak={streak} />
          </div>
        </div>
        <p className="shrink-0 text-lg font-bold tabular-nums">
          {minutes.toLocaleString("en")} min
        </p>
      </div>
      <div className="h-1.5 rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full bg-accent/70 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
    </li>
  );
}
