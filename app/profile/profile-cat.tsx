"use client";

import type { ReactNode } from "react";
import { CatPicker } from "@/components/cat-picker";
import { CatFigure } from "@/components/cat/cat-body";
import { useCatLook } from "@/hooks/use-cat-look";
import { useNow } from "@/hooks/use-now";
import type { CatLook } from "@/lib/cats";
import { bestStreak } from "@/utils/stats";

const ONE_MINUTE = 60_000;

type ProfileCatProps = {
  userId: string;
  name: string;
  initialLook: CatLook;
  /** Every recap's `created_at`, for unlocking accessories. */
  recapDates: string[];
  /** Shown between the avatar and the cat choices. */
  children: ReactNode;
};

/** The user's cat as their avatar, which changes as they pick another. */
export function ProfileCat({
  userId,
  name,
  initialLook,
  recapDates,
  children,
}: ProfileCatProps) {
  const now = useNow(ONE_MINUTE);
  const { look, error, changeLook } = useCatLook(userId, initialLook);

  return (
    <>
      <header className="flex flex-col items-center gap-3 text-center">
        <div className="glass flex size-36 items-center justify-center rounded-full">
          <CatFigure look={look} mood="awake" className="h-24" />
        </div>
        <h1 className="max-w-full text-3xl font-bold wrap-anywhere">{name}</h1>
      </header>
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
