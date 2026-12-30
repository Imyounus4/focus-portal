"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import type { FormState } from "@/lib/form-state";
import { FormMessage } from "./form-message";
import { secondaryButton } from "./styles";
import { SubmitButton } from "./submit-button";

type ConfirmActionProps = {
  trigger: string;
  /** Spoken name for the trigger when its visible text is ambiguous. */
  triggerLabel?: string;
  title: string;
  body: string;
  confirmLabel: string;
  confirmVariant?: "primary" | "danger";
  action: () => Promise<FormState>;
};

/** A button that asks for confirmation before running a server action. */
export function ConfirmAction({
  trigger,
  triggerLabel,
  title,
  body,
  confirmLabel,
  confirmVariant = "primary",
  action,
}: ConfirmActionProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, formAction] = useActionState<FormState>(() => action(), {});

  // Closing after the state commits means the refreshed page is already showing.
  useEffect(() => {
    if (!state.error) dialogRef.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        aria-label={triggerLabel}
        onClick={() => dialogRef.current?.showModal()}
        className={secondaryButton}
      >
        {trigger}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border border-line bg-surface p-5 text-foreground backdrop:bg-black/70"
      >
        <form action={formAction} className="flex flex-col gap-4">
          <h2 id={titleId} className="text-lg font-semibold wrap-anywhere">
            {title}
          </h2>
          <p className="text-muted">{body}</p>
          <FormMessage {...state} />
          <div className="flex flex-col gap-3">
            <SubmitButton variant={confirmVariant}>{confirmLabel}</SubmitButton>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={secondaryButton}
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
