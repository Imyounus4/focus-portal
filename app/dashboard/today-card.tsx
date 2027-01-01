"use client";

import type { ReactNode } from "react";
import { DailyTarget } from "@/components/daily-target";
import { useDailyFocus } from "@/hooks/use-daily-focus";
import { useNow } from "@/hooks/use-now";

type TodayCardProps = {
  userId: string;
  /** Shown below today's target. */
  children: ReactNode;
};

export function TodayCard({ userId, children }: TodayCardProps) {
  const now = useNow();
  const daily = useDailyFocus(userId);
  return (
    <DailyTarget today={daily.today(now)} onSave={daily.saveTarget}>
      {children}
    </DailyTarget>
  );
}
