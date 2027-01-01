"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { card } from "@/components/styles";
import { useNow } from "@/hooks/use-now";
import { formatGoalDate, goalTimes, type GoalDetails } from "@/lib/goal";

const ONE_MINUTE = 60_000;

/** The goal from the profile page, as a countdown. Tap to set or change it. */
export function ExamCountdown({ goal }: { goal: GoalDetails | null }) {
  const now = useNow(ONE_MINUTE);
  return (
    <Link
      href="/profile#goal"
      className={`${card} flex touch-manipulation items-center justify-between gap-4`}
    >
      <span className="min-w-0">
        <span className="block text-xl font-bold tabular-nums">
          {!goal
            ? "Set your exam date"
            : now
              ? goalTimes(goal, now).remaining
              : "–"}
        </span>
        <span className="block text-muted wrap-anywhere">
          {goal
            ? `${goal.title}, ${formatGoalDate(goal.target_date)}`
            : "See how many days you have left."}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
    </Link>
  );
}
