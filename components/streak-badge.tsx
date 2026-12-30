import { Flame } from "lucide-react";

export function StreakBadge({ streak }: { streak: number }) {
  const isActive = streak > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap ${isActive ? "text-accent" : "text-muted"}`}
    >
      <Flame
        className={`size-4 ${isActive ? "fill-accent/30" : ""}`}
        aria-hidden="true"
      />
      {isActive ? `${streak}-day streak` : "No streak yet"}
    </span>
  );
}
