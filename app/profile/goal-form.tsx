"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { secondaryButton } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import type { FormState } from "@/lib/form-state";
import { MAX_GOAL_LENGTH, type GoalDetails } from "@/lib/goal";
import { saveGoal } from "./actions";

type GoalFormProps = {
  goal: GoalDetails | null;
  /** The earliest date to offer, once the browser's date is known. */
  minDate?: string;
  onSaved: () => void;
  /** Left out when there is no goal to go back to. */
  onCancel?: () => void;
};

export function GoalForm({ goal, minDate, onSaved, onCancel }: GoalFormProps) {
  const [state, formAction] = useActionState(
    async (previous: FormState, formData: FormData) => {
      const result = await saveGoal(previous, formData);
      if (!result.error) onSaved();
      return result;
    },
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <TextField
        name="title"
        label="What are you working towards?"
        placeholder="Pass my biology exam"
        defaultValue={goal?.title}
        maxLength={MAX_GOAL_LENGTH}
        autoComplete="off"
        required
      />
      <TextField
        name="target_date"
        label="Target date"
        type="date"
        defaultValue={goal?.target_date}
        min={minDate}
        inputClassName="min-w-0 appearance-none"
        hint="Only you can see your goal."
        required
      />
      <FormMessage {...state} />
      <div className="flex flex-wrap gap-3">
        <SubmitButton>Save Goal</SubmitButton>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
