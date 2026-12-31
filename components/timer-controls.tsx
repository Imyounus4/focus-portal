import { Flag, Pause, Play } from "lucide-react";
import type { TimerState } from "@/lib/timer";
import { GraphicsModeToggle } from "./graphics-mode";
import { StatusBadge } from "./status-badge";
import { card, primaryButton, secondaryButton } from "./styles";
import { TimerRing } from "./timer-ring";

type TimerControlsProps = {
  status: TimerState["status"];
  time: string;
  /** For the ring around the time, from 0 to 1. */
  progress: number;
  caption: string;
  disabled: boolean;
  error: string | null;
  onStart: () => void;
  onPause: () => void;
  onFinish: () => void;
};

export function TimerControls({
  status,
  time,
  progress,
  caption,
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
      className={`${card} z-10 flex flex-col gap-4 [@media(min-height:600px)]:sticky [@media(min-height:600px)]:top-[calc(env(safe-area-inset-top)+0.5rem)]`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Your timer</h2>
        <div className="mr-auto">
          <GraphicsModeToggle />
        </div>
        <StatusBadge status={status} />
      </div>
      {error && (
        <p role="alert" className="text-center text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-4 sm:justify-center sm:gap-8">
        <TimerRing time={time} progress={progress} caption={caption} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:max-w-60">
          <button
            type="button"
            disabled={disabled}
            onClick={isRunning ? onPause : onStart}
            className={`${primaryButton} min-h-14`}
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
              className={`${secondaryButton} min-h-14 px-2! whitespace-nowrap`}
            >
              <Flag
                className="hidden size-5 shrink-0 sm:block"
                aria-hidden="true"
              />
              Finish Session
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
