"use client";

import { Goal as GoalIcon } from "lucide-react";
import { useState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { Stat } from "@/components/stat";
import { card, secondaryButton } from "@/components/styles";
import { useNow } from "@/hooks/use-now";
import {
  formatGoalDate,
  goalTimes,
  localDate,
  type GoalDetails,
} from "@/lib/goal";
import { removeGoal } from "./actions";
import { GoalForm } from "./goal-form";

const ONE_MINUTE = 60_000;

/** The user's goal and how long is left. Days follow the browser's clock. */
export function GoalCard({ goal }: { goal: GoalDetails | null }) {
  const now = useNow(ONE_MINUTE);
  const [isEditing, setIsEditing] = useState(false);
  const times = goal && now ? goalTimes(goal, now) : null;

  return (
    <section id="goal" className={`${card} flex scroll-mt-6 flex-col gap-4`}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <GoalIcon className="size-5 text-accent" aria-hidden="true" />
        Your goal
      </h2>

      {goal && !isEditing ? (
        <>
          <div>
            <p className="text-xl font-bold wrap-anywhere">{goal.title}</p>
            <p className="text-muted">{formatGoalDate(goal.target_date)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <Stat label="Time remaining">{times?.remaining ?? "–"}</Stat>
            <Stat label="Started">{times?.started ?? "–"}</Stat>
          </dl>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className={secondaryButton}
            >
              Change Goal
            </button>
            <ConfirmAction
              trigger="Remove"
              triggerLabel="Remove goal"
              title="Remove your goal?"
              body="You can set a new one straight away. Your sessions and streak stay."
              confirmLabel="Remove Goal"
              confirmVariant="danger"
              action={removeGoal}
            />
          </div>
        </>
      ) : (
        <GoalForm
          goal={goal}
          minDate={now ? localDate(now) : undefined}
          onSaved={() => setIsEditing(false)}
          onCancel={goal ? () => setIsEditing(false) : undefined}
        />
      )}
    </section>
  );
}
