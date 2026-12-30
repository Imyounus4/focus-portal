"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite-code";
import { UPGRADE_REQUIRED } from "@/lib/plans";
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
    } else if (error.message === UPGRADE_REQUIRED) {
      return { upgradeRequired: true };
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
  // Rooms are hidden from non-members, so the lookup happens in the database.
  const { data: roomId, error } = await supabase.rpc("join_room", { code });

  if (error) {
    console.error("Could not join room:", error.message);
    return { error: "Couldn't join the room. Please try again." };
  }
  if (!roomId) return { error: "No room matches that code." };
  redirect(`/room/${roomId}`);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // "local" keeps the user signed in on their other devices.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
