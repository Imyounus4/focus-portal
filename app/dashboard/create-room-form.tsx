"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { card } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { createRoom } from "./actions";

export function CreateRoomForm() {
  const [state, formAction] = useActionState(createRoom, {});

  return (
    <form action={formAction} className={`${card} flex flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Create a Room</h2>
      <TextField
        name="name"
        label="Room name"
        placeholder="Evening study group"
        maxLength={60}
        autoComplete="off"
        hint="Private: only people with the invite code can join."
        required
      />
      <FormMessage {...state} />
      <SubmitButton className="mt-auto">Create Room</SubmitButton>
    </form>
  );
}
