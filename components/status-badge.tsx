import type { SessionStatus } from "@/types/database";

const badges: Record<
  SessionStatus,
  { label: string; text: string; dot: string }
> = {
  running: {
    label: "Focusing",
    text: "text-focus",
    dot: "bg-focus animate-pulse motion-reduce:animate-none",
  },
  paused: { label: "Paused", text: "text-accent", dot: "bg-accent" },
  stopped: { label: "Idle", text: "text-muted", dot: "bg-muted" },
};

export function StatusBadge({ status }: { status: SessionStatus }) {
  const { label, text, dot } = badges[status];
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-medium ${text}`}
    >
      <span className={`size-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
