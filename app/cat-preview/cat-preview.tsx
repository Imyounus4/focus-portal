"use client";

import { useState } from "react";
import { CozyCatStage } from "@/components/cat/cozy-cat-stage";
import { GraphicsModeToggle } from "@/components/graphics-mode";
import { PeerStrip, type StripPeer } from "@/components/peer-strip";
import { TimerControls } from "@/components/timer-controls";
import { useNow } from "@/hooks/use-now";
import type { CatMood } from "@/lib/cat-mood";
import { ROOM_CAT } from "@/lib/cats";
import {
  elapsedSeconds,
  formatDuration,
  IDLE_TIMER,
  sessionProgress,
  type TimerState,
} from "@/lib/timer";

const GOAL_MINUTES = 50;
const START: TimerState = {
  status: "paused",
  started_at: null,
  accumulated_seconds: 32 * 60 + 18,
};

const MOODS: { id: CatMood; label: string; speech: string }[] = [
  { id: "asleep", label: "Asleep", speech: "Shh. Everyone is focusing." },
  { id: "working", label: "Working", speech: "I'm keeping watch." },
  { id: "sad", label: "Sad", speech: "Not everyone stayed with us…" },
  { id: "happy", label: "Happy", speech: "We all made it! Well done!" },
  { id: "worried", label: "Worried", speech: "Someone's on a break." },
  { id: "play", label: "Playing", speech: "Got it!" },
];

const PEERS: Omit<StripPeer, "status" | "mood">[] = [
  { id: "you", name: "You", look: ROOM_CAT },
  { id: "riya", name: "Riya", look: { coat: "silver", accessory: "bow" } },
  { id: "sam", name: "Sam", look: { coat: "snow", accessory: "glasses" } },
  { id: "nia", name: "Nia", look: { coat: "midnight", accessory: "none" } },
];

export function CatPreview() {
  const now = useNow();
  const [timer, setTimer] = useState(START);
  const [picked, setPicked] = useState(MOODS[0]);

  const seconds = elapsedSeconds(timer, now);
  const { progress, caption } = sessionProgress(seconds, {
    focusedSeconds: seconds,
    goalMinutes: GOAL_MINUTES,
  });

  return (
    <>
      <CozyCatStage
        look={ROOM_CAT}
        mood={picked.id}
        isTimerRunning={timer.status === "running"}
        energyLevel={progress}
        speech={picked.speech}
        hasSounds
      />
      <GraphicsModeToggle />
      <div role="group" aria-label="Mood" className="flex flex-wrap gap-2">
        {MOODS.map((mood) => (
          <button
            key={mood.id}
            type="button"
            aria-pressed={picked.id === mood.id}
            onClick={() => setPicked(mood)}
            className="glass min-h-11 touch-manipulation rounded-full px-4 text-sm font-bold aria-pressed:bg-accent aria-pressed:text-accent-ink"
          >
            {mood.label}
          </button>
        ))}
      </div>
      <TimerControls
        status={timer.status}
        time={formatDuration(seconds)}
        progress={progress}
        caption={caption}
        disabled={false}
        error={null}
        onStart={() =>
          setTimer({
            status: "running",
            started_at: new Date().toISOString(),
            accumulated_seconds: timer.accumulated_seconds,
          })
        }
        onPause={() =>
          setTimer({
            status: "paused",
            started_at: null,
            accumulated_seconds: elapsedSeconds(timer, Date.now()),
          })
        }
        onFinish={() => setTimer(IDLE_TIMER)}
      />
      <PeerStrip
        peers={PEERS.map((peer, i) => ({
          ...peer,
          status:
            i === 0
              ? timer.status
              : i === PEERS.length - 1
                ? "stopped"
                : "running",
          mood: i === 1 ? "asleep" : i === 2 ? "play" : "awake",
        }))}
      />
    </>
  );
}
