"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useMyTimer } from "@/hooks/use-my-timer";
import { useNow } from "@/hooks/use-now";
import { useRoomPeople } from "@/hooks/use-room-people";
import { useRoomSessions } from "@/hooks/use-room-sessions";
import { FREE_DAILY_RECAPS } from "@/lib/plans";
import type { RoomPerson } from "@/lib/room-members";
import {
  elapsedSeconds,
  formatDuration,
  IDLE_TIMER,
  type TimerState,
} from "@/lib/timer";
import type { SessionStatus } from "@/types/database";
import { PeerCard } from "./peer-card";
import { RecapModal } from "./RecapModal";
import { RoomTabs, type RoomTab } from "./room-tabs";
import { secondaryButton } from "./styles";
import { TimerControls } from "./timer-controls";
import { UpgradeModal } from "./UpgradeModal";

const STATUS_ORDER: Record<SessionStatus, number> = {
  running: 0,
  paused: 1,
  stopped: 2,
};

type RoomTimersProps = {
  roomId: string;
  currentUserId: string;
  members: RoomPerson[];
  /** Built by the page, so the one-second tick doesn't re-render them. */
  leaderboard: ReactNode;
  recaps: ReactNode;
};

export function RoomTimers({
  roomId,
  currentUserId,
  members,
  leaderboard,
  recaps,
}: RoomTimersProps) {
  const router = useRouter();
  const now = useNow();
  const { sessions, loadStatus, isDisconnected, applyRow, reload } =
    useRoomSessions(roomId);
  const people = useRoomPeople(members, sessions);
  const { timer, error, start, pause, reset } = useMyTimer({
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

  const [activeTab, setActiveTab] = useState<RoomTab>("timers");
  const [isRecapOpen, setIsRecapOpen] = useState(false);

  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  // Pausing keeps time spent writing the note out of the session, and means
  // the time isn't lost if the page closes before the recap is saved.
  function handleFinish() {
    if (timer.status === "running") void pause();
    setIsRecapOpen(true);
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

  const peerList = (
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
            isPro={peer.isPro}
            isCurrentUser={peer.id === currentUserId}
            status={peer.timer.status}
            time={showTime(peer.timer)}
          />
        ))}
      </ul>
    </section>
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

      <RecapModal
        roomId={roomId}
        isOpen={isRecapOpen}
        durationMinutes={Math.round(elapsedSeconds(timer, now) / 60)}
        onReset={reset}
        onSaved={() => setActiveTab("recaps")}
        onUpgradeRequired={() => {
          setIsRecapOpen(false);
          setIsUpgradeOpen(true);
        }}
        onClose={() => setIsRecapOpen(false)}
      />

      <UpgradeModal
        isOpen={isUpgradeOpen}
        title="You've used today's free recaps"
        body={`The free plan includes ${FREE_DAILY_RECAPS} AI recaps a day and resets at midnight India time. Your note and time are still here: tap Finish Session to go back to them.`}
        onClose={() => setIsUpgradeOpen(false)}
      />

      <RoomTabs
        active={activeTab}
        onChange={setActiveTab}
        panels={{ timers: peerList, leaderboard, recaps }}
      />
    </>
  );
}
