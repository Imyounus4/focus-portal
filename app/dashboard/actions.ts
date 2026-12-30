"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite-code";
import { createClient } from "@/utils/supabase/server";

const UNIQUE_VIOLATION = "23505";
const MAX_CODE_ATTEMPTS = 5;
const MAX_ROOM_NAME_LENGTH = 60;

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createRoom(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give your room a name." };
  if (name.length > MAX_ROOM_NAME_LENGTH) {
    return { error: `Keep the name under ${MAX_ROOM_NAME_LENGTH} characters.` };
  }

  const { supabase, user } = await requireUser();
  let roomId: string | undefined;

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS && !roomId; attempt++) {
    const { data, error } = await supabase
      .from("rooms")
      .insert({
        name,
        invite_code: generateInviteCode(),
        created_by: user.id,
      })
      .select("id")
      .single();

    if (data) {
      roomId = data.id;
    } else if (error.code !== UNIQUE_VIOLATION) {
      console.error("Could not create room:", error.message);
      break;
    }
  }

  if (!roomId) return { error: "Couldn't create the room. Please try again." };
  redirect(`/room/${roomId}`);
}

export async function joinRoom(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = normalizeInviteCode(String(formData.get("invite_code") ?? ""));
  if (!code) return { error: "Enter an invite code." };

  const { supabase } = await requireUser();
  const { data: room, error } = await supabase
    .from("rooms")
    .select("id")
    .eq("invite_code", code)
    .maybeSingle();

  if (error) {
    console.error("Could not look up room:", error.message);
    return { error: "Couldn't look up that code. Please try again." };
  }
  if (!room) return { error: "No room matches that code." };
  redirect(`/room/${room.id}`);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // "local" keeps the user signed in on their other devices.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
