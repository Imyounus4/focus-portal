"use client";

import type { ReactNode } from "react";
import { CatPicker } from "@/components/cat-picker";
import { CozyCatStage } from "@/components/cat/cozy-cat-stage";
import { DailyTarget } from "@/components/daily-target";
import { useCatLook } from "@/hooks/use-cat-look";
import { useDailyFocus } from "@/hooks/use-daily-focus";
import { useNow } from "@/hooks/use-now";
import { restingMood } from "@/lib/cat-mood";
import { dailySpeech } from "@/lib/cat-speech";
import type { CatLook } from "@/lib/cats";
import { bestStreak } from "@/utils/stats";

type HomeCatProps = {
  userId: string;
  initialLook: CatLook;
  /** Every recap's `created_at`, for unlocking accessories. */
  recapDates: string[];
  /** Shown between today's target and the wardrobe. */
  children: ReactNode;
};

/** The user's own cat at home, with today's target and the cat's wardrobe. */
export function HomeCat({
  userId,
  initialLook,
  recapDates,
  children,
}: HomeCatProps) {
  const now = useNow();
  const daily = useDailyFocus(userId);
  const { look, error, changeLook } = useCatLook(userId, initialLook);

  const today = daily.today(now);
  const status = today?.otherStatus ?? "stopped";
  const hasReachedTarget =
    !!today?.targetMinutes && today.focusedMinutes >= today.targetMinutes;

  return (
    <>
      <CozyCatStage
        look={look}
        mood={
          hasReachedTarget && status !== "running"
            ? "happy"
            : restingMood(status, userId, now)
        }
        isTimerRunning={status === "running"}
        energyLevel={
          today?.targetMinutes
            ? Math.min(1, today.focusedMinutes / today.targetMinutes)
            : 0
        }
        speech={today && dailySpeech({ ...today, status })}
        hasSounds
      />
      <DailyTarget today={today} onSave={daily.saveTarget} />
      {children}
      <CatPicker
        look={look}
        // Zero until mounted, because streak days follow the browser's clock.
        bestStreak={now ? bestStreak(recapDates) : 0}
        error={error}
        onChange={(next) => void changeLook(next)}
      />
    </>
  );
}
