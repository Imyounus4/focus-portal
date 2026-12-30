"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { ensureProfile } from "@/lib/profile";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/utils/supabase/server";

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

export async function signIn(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) return { error: error.message };

  await ensureProfile(supabase, data.user);
  redirect(safePath(formData.get("next")));
}

export async function signUp(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const { email, password } = readCredentials(formData);
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!displayName) return { error: "Enter a display name." };
  if (!email || !password) return { error: "Enter your email and password." };

  const next = safePath(formData.get("next"));
  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: origin
        ? `${origin}/auth/callback?next=${encodeURIComponent(next)}`
        : undefined,
    },
  });
  if (error) return { error: error.message };

  // No session means the Supabase project requires email confirmation.
  if (!data.session || !data.user) {
    return {
      notice: `Check ${email} for a confirmation link, then sign in here.`,
    };
  }

  await ensureProfile(supabase, data.user);
  redirect(next);
}
