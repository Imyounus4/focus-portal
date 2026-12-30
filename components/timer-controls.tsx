import { Flag, Pause, Play } from "lucide-react";
import type { TimerState } from "@/lib/timer";
import { StatusBadge } from "./status-badge";
import { card, primaryButton, secondaryButton } from "./styles";

type TimerControlsProps = {
  status: TimerState["status"];
  time: string;
  disabled: boolean;
  error: string | null;
  onStart: () => void;
  onPause: () => void;
  onFinish: () => void;
};

export function TimerControls({
  status,
  time,
  disabled,
  error,
  onStart,
  onPause,
  onFinish,
}: TimerControlsProps) {
  const isRunning = status === "running";

  return (
    // Not sticky on short screens, where it would cover most of the page.
    <section
      aria-label="Your timer"
      className={`${card} z-10 flex flex-col gap-4 shadow-lg shadow-background [@media(min-height:600px)]:sticky [@media(min-height:600px)]:top-[calc(env(safe-area-inset-top)+0.5rem)]`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Your timer</h2>
        <StatusBadge status={status} />
      </div>
      <p
        role="timer"
        aria-label="Your time"
        className="text-center font-mono text-6xl font-bold tabular-nums sm:text-7xl"
      >
        {time}
      </p>
      {error && (
        <p role="alert" className="text-center text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={isRunning ? onPause : onStart}
          className={`${primaryButton} min-h-14 flex-1`}
        >
          {isRunning ? (
            <Pause className="size-5" aria-hidden="true" />
          ) : (
            <Play className="size-5" aria-hidden="true" />
          )}
          {isRunning ? "Pause" : status === "paused" ? "Resume" : "Start"}
        </button>
        {status !== "stopped" && (
          <button
            type="button"
            disabled={disabled}
            onClick={onFinish}
            className={`${secondaryButton} min-h-14 flex-1 px-3! whitespace-nowrap`}
          >
            <Flag className="size-5 shrink-0" aria-hidden="true" />
            Finish Session
          </button>
        )}
      </div>
    </section>
  );
}
