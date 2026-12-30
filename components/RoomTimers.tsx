"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMyTimer } from "@/hooks/use-my-timer";
import { useNow } from "@/hooks/use-now";
import { useRoomPeople } from "@/hooks/use-room-people";
import { useRoomSessions } from "@/hooks/use-room-sessions";
import type { RoomPerson } from "@/lib/room-members";
import {
  elapsedSeconds,
  formatDuration,
  IDLE_TIMER,
  type TimerState,
} from "@/lib/timer";
import type { SessionStatus } from "@/types/database";
import { PeerCard } from "./peer-card";
import { secondaryButton } from "./styles";
import { TimerControls } from "./timer-controls";

const STATUS_ORDER: Record<SessionStatus, number> = {
  running: 0,
  paused: 1,
  stopped: 2,
};

type RoomTimersProps = {
  roomId: string;
  currentUserId: string;
  members: RoomPerson[];
  /** Day 5: open the AI recap modal. Called once the finished timer is saved. */
  onSessionFinish?: (durationMinutes: number) => void;
};

export function RoomTimers({
  roomId,
  currentUserId,
  members,
  onSessionFinish,
}: RoomTimersProps) {
  const router = useRouter();
  const now = useNow();
  const { sessions, loadStatus, isDisconnected, applyRow, reload } =
    useRoomSessions(roomId);
  const people = useRoomPeople(members, sessions);
  const { timer, error, start, pause, finish } = useMyTimer({
    roomId,
    userId: currentUserId,
    saved: sessions[currentUserId],
    onSaved: applyRow,
    // Shows "not found" if the save failed because the user was removed.
    onSaveFailed: () => router.refresh(),
  });

  // iOS drops the connection in the background, so catch up on return.
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState !== "visible") return;
      void reload();
      router.refresh();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [reload, router]);

  async function handleFinish() {
    const totalSeconds = await finish();
    if (totalSeconds !== null) onSessionFinish?.(Math.round(totalSeconds / 60));
  }

  const isReady = loadStatus === "ready";
  const showTime = (value: TimerState) =>
    isReady ? formatDuration(elapsedSeconds(value, now)) : "--:--";

  const peers = people
    .map((person) => ({
      ...person,
      timer:
        person.id === currentUserId
          ? timer
          : (sessions[person.id] ?? IDLE_TIMER),
    }))
    .sort(
      (a, b) => STATUS_ORDER[a.timer.status] - STATUS_ORDER[b.timer.status],
    );

  return (
    <>
      <TimerControls
        status={timer.status}
        time={showTime(timer)}
        // Starting before the saved time has loaded would overwrite it.
        disabled={!isReady}
        error={error}
        onStart={start}
        onPause={pause}
        onFinish={handleFinish}
      />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">In this room</h2>
        {loadStatus === "error" && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-danger">
              Couldn&apos;t load the timers.
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              className={secondaryButton}
            >
              Try Again
            </button>
          </div>
        )}
        {isReady && isDisconnected && (
          <p role="status" className="text-sm text-muted">
            Live updates are paused. Reconnecting…
          </p>
        )}
        <ul className="grid gap-3 sm:grid-cols-2">
          {peers.map((peer) => (
            <PeerCard
              key={peer.id}
              name={peer.name}
              isCurrentUser={peer.id === currentUserId}
              status={peer.timer.status}
              time={showTime(peer.timer)}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
