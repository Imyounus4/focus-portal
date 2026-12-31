"use client";

import { useCallback, useEffect, useState } from "react";
import { onRecapDeleted } from "@/lib/delete-recap";
import { elapsedSeconds, type TimerState } from "@/lib/timer";
import type { FocusSession } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { localDay, minutesToday, type RecapStat } from "@/utils/stats";

const DAY_START_KEY = "focus-portal:day-start";
/** How long "Are we ready?" stays up before the cat suggests a session. */
const GREETING_MS = 60_000;

type DailyData = {
  recaps: RecapStat[];
  otherTimers: FocusSession[];
  targetMinutes: number | null;
  dayStart: number;
};

function midnight(now: number): Date {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** When the app was first opened today on this device. */
function rememberDayStart(): number {
  const now = Date.now();
  try {
    const saved = Number(localStorage.getItem(DAY_START_KEY));
    if (saved && localDay(new Date(saved)) === localDay(new Date(now))) {
      return saved;
    }
    localStorage.setItem(DAY_START_KEY, String(now));
  } catch {
    // Storage can be turned off. The greeting then shows on every visit.
  }
  return now;
}

/** A timer left running overnight only counts from midnight. */
function secondsToday(timer: TimerState, now: number): number {
  const sinceMidnight = (now - midnight(now).getTime()) / 1000;
  return Math.min(elapsedSeconds(timer, now), sinceMidnight);
}

/**
 * How long the user has focused today, across all their rooms: saved recaps
 * plus timers that are still going. Pass `roomId` where the caller has that
 * room's live timer, so it isn't counted twice.
 */
export function useDailyFocus(userId: string, roomId?: string) {
  const [data, setData] = useState<DailyData | null>(null);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const dayStart = rememberDayStart();
    const [recaps, timers, target] = await Promise.all([
      supabase
        .from("recaps")
        .select("created_at, duration_minutes")
        .eq("user_id", userId)
        .gte("created_at", midnight(Date.now()).toISOString()),
      supabase
        .from("sessions")
        .select("*")
        .eq("user_id", userId)
        .neq("status", "stopped"),
      supabase
        .from("daily_targets")
        .select("minutes")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    for (const { error } of [recaps, timers, target]) {
      if (error) console.error("Could not load today's focus:", error.message);
    }
    if (recaps.error || timers.error) return;
    setData({
      recaps: recaps.data,
      otherTimers: timers.data.filter((timer) => timer.room_id !== roomId),
      targetMinutes: target.data?.minutes ?? null,
      dayStart,
    });
  }, [userId, roomId]);

  useEffect(() => {
    // Waits a tick so the first render finishes before anything changes.
    const firstLoad = setTimeout(() => void reload(), 0);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void reload();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    const stopListening = onRecapDeleted(() => void reload());
    return () => {
      clearTimeout(firstLoad);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopListening();
    };
  }, [reload]);

  /** Returns an error message, or null once saved. */
  async function saveTarget(minutes: number): Promise<string | null> {
    const { error } = await createClient()
      .from("daily_targets")
      .upsert({ user_id: userId, minutes });
    if (error) {
      console.error("Could not save target:", error.message);
      return "Couldn't save your target. Please try again.";
    }
    setData((current) => current && { ...current, targetMinutes: minutes });
    return null;
  }

  /** Null until loaded. */
  function today(now: number, liveTimer?: TimerState) {
    if (!data || !now) return null;
    const timers = [...data.otherTimers, ...(liveTimer ? [liveTimer] : [])];
    const liveSeconds = timers.reduce(
      (total, timer) => total + secondsToday(timer, now),
      0,
    );
    const isSameDay =
      localDay(new Date(data.dayStart)) === localDay(new Date(now));
    return {
      focusedMinutes:
        minutesToday(data.recaps, new Date(now)) + Math.floor(liveSeconds / 60),
      targetMinutes: data.targetMinutes,
      isNewDay: !isSameDay || now - data.dayStart < GREETING_MS,
      hour: new Date(now).getHours(),
      /** The busiest timer in the user's other rooms. */
      otherStatus: data.otherTimers.some((timer) => timer.status === "running")
        ? ("running" as const)
        : data.otherTimers.length > 0
          ? ("paused" as const)
          : ("stopped" as const),
    };
  }

  return { today, saveTarget, reload };
}
