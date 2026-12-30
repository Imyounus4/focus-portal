import type { SessionStatus } from "@/types/database";
import { ProBadge } from "./pro-badge";
import { StatusBadge } from "./status-badge";

type PeerCardProps = {
  name: string;
  isPro: boolean;
  isCurrentUser: boolean;
  status: SessionStatus;
  time: string;
};

export function PeerCard({
  name,
  isPro,
  isCurrentUser,
  status,
  time,
}: PeerCardProps) {
  const initial = Array.from(name)[0]?.toUpperCase();

  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-line text-lg font-bold"
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          <span className="truncate">
            {name}
            {isCurrentUser && " (you)"}
          </span>
          {isPro && <ProBadge />}
        </p>
        <StatusBadge status={status} />
      </div>
      <p
        className={`font-mono text-xl font-bold tabular-nums ${status === "stopped" ? "text-muted" : ""}`}
      >
        {time}
      </p>
    </li>
  );
}
