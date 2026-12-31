"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { MAX_LEGAL_NAME_LENGTH, MAX_NAME_LENGTH } from "@/lib/profile";
import { saveNames, type NamesFormState } from "./actions";

/** Asks for the user's names once. It stays open until they are saved. */
export function NamesDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [{ values, ...message }, formAction] = useActionState<
    NamesFormState,
    FormData
  >(saveNames, {});

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="names-title"
      onCancel={(event) => event.preventDefault()}
      // Some browsers let a second Escape close it anyway.
      onClose={(event) => event.currentTarget.showModal()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2.5rem)] max-w-md overflow-y-auto rounded-3xl border border-line p-5 text-foreground backdrop:bg-black/70"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <div>
          <h2 id="names-title" className="text-xl font-bold">
            What should we call you?
          </h2>
          <p className="text-muted">
            Check your names carefully. You can&apos;t change them later.
          </p>
        </div>
        <TextField
          name="first_name"
          label="First name"
          defaultValue={values?.first}
          maxLength={MAX_LEGAL_NAME_LENGTH}
          autoComplete="given-name"
          required
        />
        <TextField
          name="last_name"
          label="Last name"
          defaultValue={values?.last}
          maxLength={MAX_LEGAL_NAME_LENGTH}
          autoComplete="family-name"
          hint="Only you can see your first and last names."
          required
        />
        <TextField
          name="preferred_name"
          label="Preferred name"
          defaultValue={values?.preferred}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          hint="Everyone in your rooms sees this. No one else can have the same one."
          required
        />
        <FormMessage {...message} />
        <SubmitButton>Save Names</SubmitButton>
      </form>
    </dialog>
  );
}
