"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/form-message";
import { card } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { UpgradeModal } from "@/components/UpgradeModal";
import { FREE_ROOM_LIMIT } from "@/lib/plans";
import { createRoom } from "./actions";

export function CreateRoomForm() {
  const [state, formAction] = useActionState(createRoom, {});
  // Each submission returns a new state, so hitting the limit again reopens it.
  const [dismissedState, setDismissedState] = useState(state);

  return (
    <>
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
      <UpgradeModal
        isOpen={state.upgradeRequired === true && state !== dismissedState}
        title="You've used your free room"
        body={`The free plan includes ${FREE_ROOM_LIMIT} room of your own. You can still join as many as you like.`}
        onClose={() => setDismissedState(state)}
      />
    </>
  );
}
