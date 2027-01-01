"use client";

import { Coffee, Flag, Pause, Play } from "lucide-react";
import { ConfirmAction } from "./confirm-action";
import { primaryButton, secondaryButton } from "./styles";

/** "over" is a countdown that has ended. "break" is between two rounds. */
export type SoloPhase = "stopped" | "running" | "paused" | "over" | "break";

type SoloControlsProps = {
  phase: SoloPhase;
  isReady: boolean;
  breakLength: number;
  nextRound: number;
  /** Without internet a session can't be saved, so it can't be finished yet. */
  canFinish: boolean;
  onStart: () => void;
  onPause: () => void;
  onBreak: () => void;
  onNextRound: () => void;
  onFinish: () => void;
  onReset: () => void;
};

export function SoloControls({
  phase,
  isReady,
  breakLength,
  nextRound,
  canFinish,
  onStart,
  onPause,
  onBreak,
  onNextRound,
  onFinish,
  onReset,
}: SoloControlsProps) {
  const main = {
    stopped: { label: "Start", icon: Play, onClick: onStart },
    running: { label: "Pause", icon: Pause, onClick: onPause },
    paused: { label: "Resume", icon: Play, onClick: onStart },
    over: {
      label: `Take a ${breakLength}-Minute Break`,
      icon: Coffee,
      onClick: onBreak,
    },
    break: {
      label: `Start Round ${nextRound}`,
      icon: Play,
      onClick: onNextRound,
    },
  }[phase];
  const Icon = main.icon;

  return (
    <>
      <button
        type="button"
        disabled={!isReady}
        onClick={main.onClick}
        className={`${primaryButton} min-h-16 text-lg`}
      >
        <Icon className="size-6" aria-hidden="true" />
        {main.label}
      </button>
      {phase !== "stopped" && phase !== "running" && (
        <div className="flex gap-3">
          {canFinish && (
            <button
              type="button"
              onClick={onFinish}
              className={`${secondaryButton} min-h-14 flex-1`}
            >
              <Flag className="size-5 shrink-0" aria-hidden="true" />
              Finish Session
            </button>
          )}
          <ConfirmAction
            trigger="Reset"
            title="Reset the timer?"
            body="This clears your time without saving it."
            confirmLabel="Reset"
            confirmVariant="danger"
            action={async () => {
              onReset();
              return {};
            }}
          />
        </div>
      )}
    </>
  );
}
