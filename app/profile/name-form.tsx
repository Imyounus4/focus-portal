"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { card } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { MAX_NAME_LENGTH } from "@/lib/profile";
import { saveName } from "./actions";

export function NameForm({ name }: { name: string }) {
  const [state, formAction] = useActionState(saveName, {});

  return (
    <form action={formAction} className={`${card} flex flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Your name</h2>
      <TextField
        name="display_name"
        label="Display name"
        defaultValue={name}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="nickname"
        hint="Everyone in your rooms sees this."
        required
      />
      <FormMessage {...state} />
      <SubmitButton className="sm:self-start">Save Name</SubmitButton>
    </form>
  );
}
