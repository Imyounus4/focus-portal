"use client";

import { SubmitButton } from "@/components/submit-button";
import { turnOffReminders } from "@/lib/reminders";
import { signOut } from "./actions";

/** Also stops this device's reminders, which are about the person leaving. */
export function SignOutForm() {
  async function leave() {
    await turnOffReminders().catch((error) =>
      console.error("Could not turn off reminders:", error),
    );
    await signOut();
  }
  return (
    <form action={leave} className="shrink-0">
      <SubmitButton variant="secondary">Sign Out</SubmitButton>
    </form>
  );
}
