"use client";

import { Flag, Pause, Play } from "lucide-react";
import { useState } from "react";
import { useNow } from "@/hooks/use-now";
import { useSoloTimer } from "@/hooks/use-solo-timer";
import { restingMood } from "@/lib/cat-mood";
import { ROOM_CAT, type CatLook } from "@/lib/cats";
import { soloSeconds } from "@/lib/solo-timer";
import { formatDuration, sessionProgress } from "@/lib/timer";
import { CozyCatStage } from "./cat/cozy-cat-stage";
import { ConfirmAction } from "./confirm-action";
import { GraphicsModeToggle } from "./graphics-mode";
import { MyRecaps } from "./my-recaps";
import { RecapModal } from "./RecapModal";
import { SoloLength } from "./solo-length";
import { StatusBadge } from "./status-badge";
import { card, primaryButton, secondaryButton } from "./styles";
import { TimerRing } from "./timer-ring";

const SPEECH = {
  stopped: "Ready when you are.",
  running: "Shh. We're focusing.",
  paused: "Enjoy your break. I'll keep your spot warm.",
};

type SoloTimerProps = {
  /** Null when signed out. The timer works either way. */
  user: { id: string; look: CatLook } | null;
};

export function SoloTimer({ user }: SoloTimerProps) {
  const now = useNow();
  const { timer, start, pause, reset, setTarget } = useSoloTimer();
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  // The saved timer and the clock are only known in the browser.
  const isReady = now > 0;
  const { status, target_minutes: target } = timer;
  const seconds = soloSeconds(timer, now);
  const isDone = target !== null && seconds >= target * 60;
  const isRunning = status === "running" && !isDone;
  const { progress, caption } = sessionProgress(
    seconds,
    target ? { focusedSeconds: seconds, goalMinutes: target } : null,
  );

  // Pausing keeps time spent writing the note out of the session.
  function finish() {
    if (status === "running") pause();
    setIsRecapOpen(true);
  }

  return (
    <>
      <section
        aria-labelledby="solo-title"
        className={`${card} flex flex-col items-center gap-5`}
      >
        <div className="flex w-full items-center justify-between gap-3">
          <h1 id="solo-title" className="text-lg font-semibold">
            Solo timer
          </h1>
          <div className="mr-auto">
            <GraphicsModeToggle />
          </div>
          <StatusBadge status={isDone ? "stopped" : status} />
        </div>

        {isReady && status === "stopped" && (
          <SoloLength target={target} onChange={setTarget} />
        )}

        <TimerRing
          time={
            isReady
              ? formatDuration(target ? target * 60 - seconds : seconds)
              : "--:--"
          }
          progress={progress}
          caption={isDone ? "Time's up" : caption}
          isLarge
        />

        <div className="flex w-full max-w-md flex-col gap-3">
          {!isDone && (
            <button
              type="button"
              disabled={!isReady}
              onClick={isRunning ? pause : start}
              className={`${primaryButton} min-h-16 text-lg`}
            >
              {isRunning ? (
                <Pause className="size-6" aria-hidden="true" />
              ) : (
                <Play className="size-6" aria-hidden="true" />
              )}
              {isRunning ? "Pause" : status === "paused" ? "Resume" : "Start"}
            </button>
          )}
          {status !== "stopped" && (
            <div className="grid grid-cols-[1fr_auto] gap-3">
              <button
                type="button"
                onClick={finish}
                className={`${isDone ? primaryButton : secondaryButton} min-h-14`}
              >
                <Flag className="size-5 shrink-0" aria-hidden="true" />
                Finish Session
              </button>
              <ConfirmAction
                trigger="Reset"
                title="Reset the timer?"
                body="This clears your time without saving it."
                confirmLabel="Reset"
                confirmVariant="danger"
                action={async () => {
                  reset();
                  return {};
                }}
              />
            </div>
          )}
          {savedCount > 0 && status === "stopped" && (
            <p role="status" className="text-center font-medium text-accent">
              Session saved. It&apos;s in your study logs below.
            </p>
          )}
        </div>
      </section>

      <CozyCatStage
        look={user?.look ?? ROOM_CAT}
        mood={isDone ? "happy" : restingMood(status, user?.id ?? "", now)}
        isTimerRunning={isRunning}
        energyLevel={progress}
        speech={
          isReady ? (isDone ? "Time's up! Well done!" : SPEECH[status]) : null
        }
        hasSounds
      />

      {user && <MyRecaps userId={user.id} savedCount={savedCount} />}

      <RecapModal
        roomId={null}
        isGuest={!user}
        isOpen={isRecapOpen}
        durationMinutes={Math.round(seconds / 60)}
        onReset={reset}
        onSaved={() => setSavedCount((count) => count + 1)}
        onClose={() => setIsRecapOpen(false)}
      />
    </>
  );
}
