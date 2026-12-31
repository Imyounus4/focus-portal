"use client";

import { useState, type ReactNode } from "react";
import { CatHouse } from "@/components/cat/cat-house";
import { DailyTarget } from "@/components/daily-target";
import { useDailyFocus } from "@/hooks/use-daily-focus";
import { useNow } from "@/hooks/use-now";
import { restingPose } from "@/lib/cat-pose";
import { dailySpeech } from "@/lib/cat-speech";
import type { CatLook } from "@/lib/cats";
import { createClient } from "@/utils/supabase/client";
import { bestStreak } from "@/utils/stats";
import { CatPicker } from "./cat-picker";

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
  const [look, setLook] = useState(initialLook);
  const [error, setError] = useState<string>();

  const today = daily.today(now);
  const status = today?.otherStatus ?? "stopped";
  const hasReachedTarget =
    !!today?.targetMinutes && today.focusedMinutes >= today.targetMinutes;

  async function changeLook(next: CatLook) {
    const previous = look;
    setLook(next);
    setError(undefined);
    const { error: saveError } = await createClient()
      .from("cats")
      .upsert({ user_id: userId, ...next });
    if (!saveError) return;
    console.error("Could not save cat:", saveError.message);
    // Leaves a newer choice alone if they have already tapped another.
    setLook((current) => (current === next ? previous : current));
    setError("Couldn't save your cat. Please try again.");
  }

  return (
    <>
      <CatHouse
        look={look}
        pose={
          hasReachedTarget && status !== "running"
            ? "happy"
            : restingPose(status, userId, now)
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
