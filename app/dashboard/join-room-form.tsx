"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { card } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { joinRoom } from "./actions";

export function JoinRoomForm() {
  const [state, formAction] = useActionState(joinRoom, {});

  return (
    <form action={formAction} className={`${card} flex flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Join with Invite Code</h2>
      <TextField
        name="invite_code"
        label="Invite code"
        placeholder="ABC234"
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        inputClassName="font-mono tracking-widest uppercase"
        required
      />
      <FormMessage {...state} />
      <SubmitButton variant="secondary" className="mt-auto">
        Join Room
      </SubmitButton>
    </form>
  );
}
