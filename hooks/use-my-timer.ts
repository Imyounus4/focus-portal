"use client";

import { useRef, useState } from "react";
import { elapsedSeconds, IDLE_TIMER, type TimerState } from "@/lib/timer";
import type { FocusSession } from "@/types/database";
import { createClient } from "@/utils/supabase/client";

type MyTimerOptions = {
  roomId: string;
  userId: string;
  saved: FocusSession | undefined;
  onSaved: (row: FocusSession) => void;
  onSaveFailed: () => void;
};

/** The current user's timer, with taps shown before the database confirms them. */
export function useMyTimer({
  roomId,
  userId,
  saved,
  onSaved,
  onSaveFailed,
}: MyTimerOptions) {
  const [optimistic, setOptimistic] = useState<TimerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Saves run one at a time, so quick taps can't reach the database out of order.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pendingCount = useRef(0);

  const timer: TimerState = optimistic ?? saved ?? IDLE_TIMER;

  async function send(next: TimerState) {
    const table = createClient().from("sessions");
    const query =
      next.status === "running"
        ? table.upsert(
            { room_id: roomId, user_id: userId, ...next },
            { onConflict: "room_id,user_id" },
          )
        : table.update(next).eq("room_id", roomId).eq("user_id", userId);
    return query.select().single();
  }

  function save(next: TimerState): Promise<boolean> {
    pendingCount.current += 1;
    setOptimistic(next);
    setError(null);

    const result = queue.current.then(async () => {
      const { data, error: saveError } = await send(next);
      pendingCount.current -= 1;

      if (data) onSaved(data);
      // Dropping the optimistic value falls back to what the database holds.
      if (pendingCount.current === 0) setOptimistic(null);
      if (saveError) {
        console.error("Could not save timer:", saveError.message);
        setError("Couldn't save your timer. Check your connection and try again.");
        onSaveFailed();
      }
      return !saveError;
    });
    queue.current = result;
    return result;
  }

  function start() {
    return save({
      status: "running",
      started_at: new Date().toISOString(),
      accumulated_seconds:
        timer.status === "paused" ? timer.accumulated_seconds : 0,
    });
  }

  function pause() {
    return save({
      status: "paused",
      started_at: null,
      accumulated_seconds: elapsedSeconds(timer, Date.now()),
    });
  }

  /** Resets the timer. Resolves to the session's length, or null if not saved. */
  async function finish(): Promise<number | null> {
    const totalSeconds = elapsedSeconds(timer, Date.now());
    return (await save(IDLE_TIMER)) ? totalSeconds : null;
  }

  return { timer, error, start, pause, finish };
}
