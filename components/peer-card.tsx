import type { CatLook } from "@/lib/cats";
import type { SessionStatus } from "@/types/database";
import { CatFigure, type CatPose } from "./cat/cat-body";
import { StatusBadge } from "./status-badge";

type PeerCardProps = {
  name: string;
  isCurrentUser: boolean;
  status: SessionStatus;
  time: string;
  look: CatLook;
  pose: CatPose;
};

export function PeerCard({
  name,
  isCurrentUser,
  status,
  time,
  look,
  pose,
}: PeerCardProps) {
  return (
    <li className="glass flex items-center gap-3 rounded-3xl p-4">
      <CatFigure look={look} pose={pose} className="h-20 w-22 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {name}
          {isCurrentUser && " (you)"}
        </p>
        <StatusBadge status={status} />
        <p
          className={`text-xl font-extrabold tabular-nums ${status === "stopped" ? "text-muted" : ""}`}
        >
          {time}
        </p>
      </div>
    </li>
  );
}
