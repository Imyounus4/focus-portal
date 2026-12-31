"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import type { FormState } from "@/lib/form-state";
import { MAX_NAME_LENGTH } from "@/lib/profile";
import { signIn, signUp } from "./actions";

export type AuthMode = "signin" | "signup";

type AuthFormProps = { mode: AuthMode; next: string; notice?: string };

export function AuthForm({ mode, next, notice }: AuthFormProps) {
  const isSignUp = mode === "signup";
  const [state, formAction] = useActionState<FormState, FormData>(
    isSignUp ? signUp : signIn,
    { notice },
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      {isSignUp && (
        <TextField
          name="display_name"
          label="Display name"
          autoComplete="nickname"
          maxLength={MAX_NAME_LENGTH}
          required
        />
      )}
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        required
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        minLength={isSignUp ? 6 : undefined}
        hint={isSignUp ? "At least 6 characters." : undefined}
        required
      />
      <FormMessage {...state} />
      <SubmitButton>{isSignUp ? "Create Account" : "Sign In"}</SubmitButton>
    </form>
  );
}
