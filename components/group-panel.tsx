"use client";

import { useState } from "react";
import type { ParticipantState } from "@/lib/group-session";
import type { FormState } from "@/lib/form-state";
import type { GroupSession } from "@/types/database";
import { ConfirmAction } from "./confirm-action";
import { FormMessage } from "./form-message";
import { GroupSetup, type GroupSettings } from "./group-setup";
import { ProgressBar } from "./progress-bar";
import { card, primaryButton, secondaryButton } from "./styles";

export type MyPart = {
  state: ParticipantState;
  focusedSeconds: number;
  breakSeconds: number;
};

type GroupPanelProps = {
  session: GroupSession | null;
  lastSession: GroupSession | null;
  isOwner: boolean;
  /** How many people joined, and how many of them reached the goal. */
  joinedCount: number;
  doneCount: number;
  /** Null until the current user joins. */
  me: MyPart | null;
  onStart: (settings: GroupSettings) => Promise<string | null>;
  onJoin: () => Promise<string | null>;
  onEnd: () => Promise<FormState>;
};

const STATE_TEXT: Record<ParticipantState, string> = {
  focusing: "You're focusing. Lovely.",
  "on-break": "You're on a break.",
  "over-break": "Your break ran over. Reach the goal to cheer the cat up.",
  done: "You reached the goal!",
  left: "You finished early. Join again to cheer the cat up.",
};

function breakLeft(session: GroupSession, me: MyPart): string {
  if (session.break_minutes === 0) return "No breaks";
  const left = Math.max(0, session.break_minutes * 60 - me.breakSeconds);
  return left < 60
    ? `${left} sec of break left`
    : `${Math.ceil(left / 60)} min of break left`;
}

export function GroupPanel({
  session,
  lastSession,
  isOwner,
  joinedCount,
  doneCount,
  me,
  onStart,
  onJoin,
  onEnd,
}: GroupPanelProps) {
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string>();

  async function handleStart(settings: GroupSettings) {
    const failure = await onStart(settings);
    if (!failure) setIsSettingUp(false);
    return failure;
  }

  async function handleJoin() {
    setIsJoining(true);
    setJoinError(undefined);
    const failure = await onJoin();
    setIsJoining(false);
    if (failure) setJoinError(failure);
  }

  if (!session) {
    return (
      <section className={`${card} flex flex-col gap-4`}>
        <div>
          <h2 className="text-lg font-semibold">Group session</h2>
          <p className="text-muted">
            {isOwner
              ? "Set one goal for everyone and look after the cat together."
              : "The room owner can start one. You can still use your own timer."}
          </p>
        </div>
        {isOwner &&
          (isSettingUp ? (
            <GroupSetup previous={lastSession} onStart={handleStart} />
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingUp(true)}
              className={secondaryButton}
            >
              Set Up a Group Session
            </button>
          ))}
      </section>
    );
  }

  const goalSeconds = session.goal_minutes * 60;
  const canJoin = !me || me.state === "left";

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            Group session: {session.goal_minutes} min
          </h2>
          <p className="text-sm text-muted">
            {session.mode === "together" ? "All together" : "Each their own"} ·{" "}
            {session.break_minutes === 0
              ? "no breaks"
              : `${session.break_minutes} min break each`}
          </p>
          <p className="text-sm text-muted">
            {joinedCount} joined · {doneCount} reached the goal
          </p>
        </div>
        {isOwner && (
          <ConfirmAction
            trigger="End"
            triggerLabel="End the group session"
            title="End the group session?"
            body="It ends for everyone and the cat won't be sad. Everyone's own timer keeps going."
            confirmLabel="End Session"
            action={onEnd}
          />
        )}
      </div>

      {me && (
        <div className="flex flex-col gap-2">
          <p className="font-bold">{STATE_TEXT[me.state]}</p>
          {me.state !== "left" && (
            <ProgressBar
              label="Your progress to the group goal"
              value={me.state === "done" ? 1 : me.focusedSeconds / goalSeconds}
            />
          )}
          {(me.state === "focusing" || me.state === "on-break") && (
            <p className="flex flex-wrap justify-between gap-x-4 text-sm text-muted">
              <span>
                {Math.ceil((goalSeconds - me.focusedSeconds) / 60)} min to go
              </span>
              <span>{breakLeft(session, me)}</span>
            </p>
          )}
        </div>
      )}

      <FormMessage error={joinError} />
      {canJoin && (
        <button
          type="button"
          disabled={isJoining}
          aria-busy={isJoining}
          onClick={() => void handleJoin()}
          className={primaryButton}
        >
          {me ? "Join Again" : "Join & Start My Timer"}
        </button>
      )}
    </section>
  );
}
