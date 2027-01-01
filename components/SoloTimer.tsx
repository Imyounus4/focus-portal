"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useChime } from "@/hooks/use-chime";
import { useNow } from "@/hooks/use-now";
import { useSoloTimer } from "@/hooks/use-solo-timer";
import { useTabTitle } from "@/hooks/use-tab-title";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { restingMood, type CatMood } from "@/lib/cat-mood";
import { ROOM_CAT, type CatLook } from "@/lib/cats";
import {
  breakEndsAt,
  breakMinutes,
  MAX_SOLO_NOTE_LENGTH,
  soloEndsAt,
  soloSeconds,
} from "@/lib/solo-timer";
import { formatDuration, sessionProgress } from "@/lib/timer";
import { CatRing } from "./cat/cat-ring";
import { MainNav } from "./main-nav";
import { RecapModal } from "./RecapModal";
import { SoloControls, type SoloPhase } from "./solo-controls";
import { SoloLength } from "./solo-length";
import { card } from "./styles";

const SPEECH: Record<SoloPhase, string> = {
  stopped: "Ready when you are.",
  running: "Shh. We're focusing.",
  paused: "Take your time. I'll be here.",
  over: "Time's up! Well done!",
  break: "Stretch and have some water.",
};

type SoloTimerProps = {
  /** Null when signed out. The timer works either way. */
  user: { id: string; look: CatLook } | null;
  /** On the page that opens without internet, where nothing can be saved. */
  isOffline?: boolean;
  /** Shown below the timer, except while focusing. */
  children?: ReactNode;
};

export function SoloTimer({
  user,
  isOffline = false,
  children,
}: SoloTimerProps) {
  const now = useNow();
  const solo = useSoloTimer();
  const { timer } = solo;
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  // The saved timer and the clock are only known in the browser.
  const isReady = now > 0;
  const { target_minutes: target, round } = timer;
  const seconds = soloSeconds(timer, now);
  const breakEnd = breakEndsAt(timer);
  const phase: SoloPhase = breakEnd
    ? "break"
    : target !== null && seconds >= target * 60
      ? "over"
      : timer.status;
  const isRunning = phase === "running";

  const breakLength = target ? breakMinutes(target) : 0;
  const breakLeft = breakEnd
    ? Math.max(0, Math.ceil((breakEnd - now) / 1000))
    : 0;
  const isBreakOver = phase === "break" && breakLeft === 0;

  const session = sessionProgress(
    seconds,
    target ? { focusedSeconds: seconds, goalMinutes: target } : null,
  );
  const progress =
    phase === "break" ? 1 - breakLeft / (breakLength * 60) : session.progress;
  // A countdown's ring explains itself. A stopwatch's goes in rounds.
  const caption = target
    ? round > 1 || phase === "break"
      ? `Round ${round}${phase === "break" ? " done" : ""}`
      : ""
    : session.caption;

  const time = formatDuration(
    phase === "break" ? breakLeft : target ? target * 60 - seconds : seconds,
  );
  const speech = isBreakOver ? `Ready for round ${round + 1}?` : SPEECH[phase];
  const mood: CatMood =
    phase === "over"
      ? "happy"
      : phase === "break"
        ? "play"
        : restingMood(timer.status, user?.id ?? "", now);

  const titles: Record<SoloPhase, string | null> = {
    stopped: null,
    running: time,
    paused: `Paused ${time}`,
    over: "Time's up!",
    break: isBreakOver ? "Break over" : `Break ${time}`,
  };
  useTabTitle(isReady ? titles[phase] : null);
  useChime(breakEnd ?? soloEndsAt(timer), target !== null);
  // Through the break too, or its chime couldn't play.
  useWakeLock(isReady && (isRunning || (phase === "break" && !isBreakOver)));

  // Pausing keeps time spent writing the note out of the session.
  function finish() {
    if (timer.status === "running") solo.pause();
    setHasSaved(false);
    setIsRecapOpen(true);
  }

  return (
    <>
      {/* Focus view: while the timer runs, everything else is hidden. */}
      {!isOffline && (
        <div className={isRunning ? "hidden" : "contents"}>
          <MainNav />
        </div>
      )}

      <section
        aria-labelledby="solo-title"
        data-focus-view={isRunning || undefined}
        className={`flex flex-col items-center gap-4 ${isRunning ? "flex-1 justify-center" : card}`}
      >
        <h1 id="solo-title" className="sr-only">
          Solo timer
        </h1>

        {isReady && phase === "stopped" && (
          <>
            <SoloLength target={target} onChange={solo.setTarget} />
            <input
              type="text"
              aria-label="What are you working on? Optional."
              placeholder="What are you working on?"
              value={timer.note}
              maxLength={MAX_SOLO_NOTE_LENGTH}
              autoComplete="off"
              enterKeyHint="done"
              onChange={(event) => solo.setNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className="min-h-11 w-full max-w-md rounded-full border border-line bg-background px-4 text-center text-base placeholder:text-muted"
            />
          </>
        )}

        <CatRing
          look={user?.look ?? ROOM_CAT}
          mood={mood}
          progress={progress}
        />

        <div className="flex flex-col items-center gap-2 text-center">
          <p
            role="timer"
            aria-label={phase === "break" ? "Break left" : "Your time"}
            className={`leading-none font-extrabold tabular-nums ${time.length > 5 ? "text-6xl" : "text-7xl"}`}
          >
            {isReady ? time : "--:--"}
          </p>
          <p role="status" className="min-h-6 font-semibold text-muted">
            {isReady && speech}
          </p>
          {isReady && caption && (
            <p className="text-sm text-muted">{caption}</p>
          )}
        </div>

        <div className="flex w-full max-w-md flex-col gap-3">
          <SoloControls
            phase={phase}
            isReady={isReady}
            breakLength={breakLength}
            nextRound={round + 1}
            canFinish={!isOffline}
            onStart={() => {
              setHasSaved(false);
              solo.start();
            }}
            onPause={solo.pause}
            onBreak={solo.startBreak}
            onNextRound={solo.startNextRound}
            onFinish={finish}
            onReset={solo.reset}
          />
          {hasSaved && phase === "stopped" && (
            <p role="status" className="text-center font-medium">
              Session saved.{" "}
              <Link
                href="/study"
                className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"
              >
                See it in Study
              </Link>
            </p>
          )}
        </div>
      </section>

      <div hidden={isRunning}>{children}</div>

      <RecapModal
        roomId={null}
        isGuest={!user}
        isOpen={isRecapOpen}
        durationMinutes={Math.round((timer.banked_seconds + seconds) / 60)}
        initialNote={timer.note}
        onReset={solo.reset}
        onSaved={() => setHasSaved(true)}
        onClose={() => setIsRecapOpen(false)}
      />
    </>
  );
}
