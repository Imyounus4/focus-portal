"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useDailyFocus } from "@/hooks/use-daily-focus";
import { useGroupSession } from "@/hooks/use-group-session";
import { useMyTimer } from "@/hooks/use-my-timer";
import { useNow } from "@/hooks/use-now";
import { useRoomPeople } from "@/hooks/use-room-people";
import { useRoomSessions } from "@/hooks/use-room-sessions";
import { GROUP_MOODS, restingMood, soloMood } from "@/lib/cat-mood";
import { dailySpeech, groupSpeech } from "@/lib/cat-speech";
import { defaultCat, ROOM_CAT, type CatsByUser } from "@/lib/cats";
import {
  breakSecondsUsed,
  focusedSeconds,
  groupMood,
  participantState,
} from "@/lib/group-session";
import type { RoomPerson } from "@/lib/room-members";
import {
  elapsedSeconds,
  formatDuration,
  IDLE_TIMER,
  sessionProgress,
  type TimerState,
} from "@/lib/timer";
import type { SessionStatus } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { CozyCatStage } from "./cat/cozy-cat-stage";
import { DailyTarget } from "./daily-target";
import { GroupPanel } from "./group-panel";
import type { GroupSettings } from "./group-setup";
import { LeaveEarlyDialog } from "./leave-early-dialog";
import { PeerCard } from "./peer-card";
import { PeerStrip } from "./peer-strip";
import { RecapModal } from "./RecapModal";
import { RoomTabs, type RoomTab } from "./room-tabs";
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
  isOwner: boolean;
  members: RoomPerson[];
  cats: CatsByUser;
  /** Built by the page, so the one-second tick doesn't re-render them. */
  leaderboard: ReactNode;
  recaps: ReactNode;
};

export function RoomTimers({
  roomId,
  currentUserId,
  isOwner,
  members,
  cats,
  leaderboard,
  recaps,
}: RoomTimersProps) {
  const router = useRouter();
  const now = useNow();
  const { sessions, loadStatus, isDisconnected, applyRow, reload } =
    useRoomSessions(roomId);
  const people = useRoomPeople(members, sessions);
  const { timer, error, start, pause, reset, settled } = useMyTimer({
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
  const [isLeavingEarly, setIsLeavingEarly] = useState(false);

  const daily = useDailyFocus(currentUserId, roomId);
  const group = useGroupSession(roomId);
  const { session } = group;
  const timerOf = (userId: string): TimerState =>
    userId === currentUserId ? timer : (sessions[userId] ?? IDLE_TIMER);
  const catOf = (userId: string) => cats[userId] ?? defaultCat(userId);

  // Until the timers load, everyone would look like they were on a break.
  const parts = new Map(
    session && loadStatus === "ready" && now
      ? group.participants.map((participant) => {
          const theirTimer = timerOf(participant.user_id);
          return [
            participant.user_id,
            {
              state: participantState(session, participant, theirTimer, now),
              focusedSeconds: focusedSeconds(participant, theirTimer, now),
              breakSeconds: breakSecondsUsed(participant, now),
            },
          ] as const;
        })
      : [],
  );
  const me = parts.get(currentUserId) ?? null;

  /** Calls a group function. Returns an error message, or null if it worked. */
  async function runGroupAction(
    action: "join_group_session" | "leave_group_session" | "end_group_session",
  ): Promise<string | null> {
    const { error: actionError } = await createClient().rpc(action, {
      target_room_id: roomId,
    });
    await group.reload();
    if (!actionError) return null;
    console.error(`Could not ${action}:`, actionError.message);
    return "That didn't work. Check your connection and try again.";
  }

  async function joinGroup() {
    // A reset still on its way would arrive after joining and count as leaving.
    await settled();
    const failure = await runGroupAction("join_group_session");
    if (!failure && timer.status !== "running") {
      await start();
      // Starting the timer ends the pause that joining began.
      await group.reload();
    }
    return failure;
  }

  async function startGroup({
    mode,
    goalMinutes,
    breakMinutes,
  }: GroupSettings) {
    const { error: startError } = await createClient().rpc(
      "start_group_session",
      {
        target_room_id: roomId,
        session_mode: mode,
        goal: goalMinutes,
        break_allowance: breakMinutes,
      },
    );
    if (startError) {
      console.error("Could not start group session:", startError.message);
      return "Couldn't start the session. Please try again.";
    }
    return joinGroup();
  }

  const isBeforeGoal =
    me !== null && me.state !== "done" && me.state !== "left";

  // Pausing keeps time spent writing the note out of the session, and means
  // the time isn't lost if the page closes before the recap is saved.
  function finish() {
    setIsLeavingEarly(false);
    if (timer.status === "running") void pause();
    setIsRecapOpen(true);
  }

  function handleFinish() {
    if (isBeforeGoal) setIsLeavingEarly(true);
    else finish();
  }

  const isReady = loadStatus === "ready";
  const showTime = (value: TimerState) =>
    isReady ? formatDuration(elapsedSeconds(value, now)) : "--:--";

  const peers = people
    .map((person) => ({
      ...person,
      timer: timerOf(person.id),
    }))
    .sort(
      (a, b) => STATUS_ORDER[a.timer.status] - STATUS_ORDER[b.timer.status],
    );

  // In "each their own", someone's cat follows how they are doing. In "all
  // together" the shared cat does, so members' cats don't point anyone out.
  const moodOf = (userId: string) => {
    const part = session?.mode === "solo" ? parts.get(userId) : undefined;
    return (
      (part && soloMood(part.state)) ??
      restingMood(timerOf(userId).status, userId, now)
    );
  };

  const sharedMood =
    session?.mode === "together"
      ? groupMood([...parts.values()].map((part) => part.state))
      : null;
  const today = daily.today(now, isReady ? timer : undefined);
  const mood = sharedMood ? GROUP_MOODS[sharedMood] : moodOf(currentUserId);
  const { progress, caption } = sessionProgress(
    elapsedSeconds(timer, now),
    me && session && me.state !== "left"
      ? {
          focusedSeconds: me.focusedSeconds,
          goalMinutes: session.goal_minutes,
        }
      : null,
  );
  const speech =
    (sharedMood && groupSpeech(sharedMood)) ??
    (mood === "sad" ? "I missed you. Shall we try again?" : null) ??
    (today && dailySpeech({ ...today, status: timer.status }));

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
            isCurrentUser={peer.id === currentUserId}
            status={peer.timer.status}
            time={showTime(peer.timer)}
            look={catOf(peer.id)}
            mood={moodOf(peer.id)}
          />
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <CozyCatStage
        look={sharedMood ? ROOM_CAT : catOf(currentUserId)}
        mood={mood}
        isTimerRunning={timer.status === "running"}
        energyLevel={me?.state === "done" ? 1 : progress}
        // Waits for the session, or the cat would change its mind on loading.
        speech={isReady ? speech : null}
        hasSounds
      />

      <TimerControls
        status={timer.status}
        time={showTime(timer)}
        progress={me?.state === "done" ? 1 : progress}
        caption={caption}
        // Starting before the saved time has loaded would overwrite it.
        disabled={!isReady}
        error={error}
        onStart={start}
        onPause={pause}
        onFinish={handleFinish}
      />

      <PeerStrip
        peers={peers.map((peer) => ({
          id: peer.id,
          name: peer.id === currentUserId ? "You" : peer.name,
          status: peer.timer.status,
          look: catOf(peer.id),
          mood: moodOf(peer.id),
        }))}
      />

      {group.isLoaded && (
        <GroupPanel
          session={session}
          lastSession={group.lastSession}
          isOwner={isOwner}
          joinedCount={parts.size}
          doneCount={
            [...parts.values()].filter((part) => part.state === "done").length
          }
          me={me}
          onStart={startGroup}
          onJoin={joinGroup}
          onEnd={async () => ({
            error: (await runGroupAction("end_group_session")) ?? undefined,
          })}
        />
      )}

      <DailyTarget today={today} onSave={daily.saveTarget} />

      {session && (
        <LeaveEarlyDialog
          isOpen={isLeavingEarly && isBeforeGoal}
          mode={session.mode}
          minutesLeft={Math.ceil(
            (session.goal_minutes * 60 - (me?.focusedSeconds ?? 0)) / 60,
          )}
          look={session.mode === "together" ? ROOM_CAT : catOf(currentUserId)}
          onStay={() => setIsLeavingEarly(false)}
          onLeave={() => {
            // If this fails, resetting the timer records it instead.
            void runGroupAction("leave_group_session");
            finish();
          }}
        />
      )}

      <RecapModal
        roomId={roomId}
        isOpen={isRecapOpen}
        durationMinutes={Math.round(elapsedSeconds(timer, now) / 60)}
        onReset={reset}
        onSaved={() => {
          setActiveTab("recaps");
          void daily.reload();
        }}
        onClose={() => setIsRecapOpen(false)}
      />

      <RoomTabs
        active={activeTab}
        onChange={setActiveTab}
        panels={{ timers: peerList, leaderboard, recaps }}
      />
    </>
  );
}
