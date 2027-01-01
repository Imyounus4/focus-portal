"use client";

import { Flag, Pause, Play } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useChime } from "@/hooks/use-chime";
import { useNow } from "@/hooks/use-now";
import { useSoloTimer } from "@/hooks/use-solo-timer";
import { useTabTitle } from "@/hooks/use-tab-title";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { restingMood } from "@/lib/cat-mood";
import { ROOM_CAT, type CatLook } from "@/lib/cats";
import { soloEndsAt, soloSeconds } from "@/lib/solo-timer";
import { formatDuration, sessionProgress } from "@/lib/timer";
import { CatRing } from "./cat/cat-ring";
import { ConfirmAction } from "./confirm-action";
import { MyRecaps } from "./my-recaps";
import { RecapModal } from "./RecapModal";
import { SoloLength } from "./solo-length";
import { card, primaryButton, secondaryButton } from "./styles";
import { MainNav } from "./main-nav";

const SPEECH = {
  stopped: "Ready when you are.",
  running: "Shh. We're focusing.",
  paused: "Enjoy your break. I'll be here.",
};

type SoloTimerProps = {
  /** Null when signed out. The timer works either way. */
  user: { id: string; look: CatLook } | null;
  /** Shown below the timer, except while focusing. */
  children?: ReactNode;
};

export function SoloTimer({ user, children }: SoloTimerProps) {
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

  const time = formatDuration(target ? target * 60 - seconds : seconds);
  const speech = isDone ? "Time's up! Well done!" : SPEECH[status];

  useChime(soloEndsAt(timer), target !== null);
  useWakeLock(isReady && isRunning);
  useTabTitle(
    !isReady || status === "stopped"
      ? null
      : isDone
        ? "Time's up!"
        : isRunning
          ? time
          : `Paused ${time}`,
  );

  // Pausing keeps time spent writing the note out of the session.
  function finish() {
    if (status === "running") pause();
    setIsRecapOpen(true);
  }

  return (
    <>
      {/* Focus view: while the timer runs, everything else is hidden. */}
      <div className={isRunning ? "hidden" : "contents"}>
        <MainNav />
      </div>

      <section
        aria-labelledby="solo-title"
        data-focus-view={isRunning || undefined}
        className={`flex flex-col items-center gap-4 ${isRunning ? "flex-1 justify-center" : card}`}
      >
        <h1 id="solo-title" className="sr-only">
          Solo timer
        </h1>

        {isReady && status === "stopped" && (
          <SoloLength target={target} onChange={setTarget} />
        )}

        <CatRing
          look={user?.look ?? ROOM_CAT}
          mood={isDone ? "happy" : restingMood(status, user?.id ?? "", now)}
          isTimerRunning={isRunning}
          energyLevel={progress}
          progress={progress}
          isFocusing={isRunning}
        />

        <div className="flex flex-col items-center gap-2 text-center">
          <p
            role="timer"
            aria-label="Your time"
            className={`leading-none font-extrabold tabular-nums ${time.length > 5 ? "text-6xl" : "text-7xl"}`}
          >
            {isReady ? time : "--:--"}
          </p>
          <p role="status" className="min-h-6 font-semibold text-muted">
            {isReady && speech}
          </p>
          {/* A countdown's ring explains itself. A stopwatch's goes in rounds. */}
          {isReady && !target && caption && (
            <p className="text-sm text-muted">{caption}</p>
          )}
        </div>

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
          {status !== "stopped" && !isRunning && (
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

      {/* Hidden, not removed, so the study logs don't load again on a pause. */}
      <div hidden={isRunning}>
        {user && <MyRecaps userId={user.id} savedCount={savedCount} />}
        {children}
      </div>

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
