"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/utils/supabase/server";

// The database functions check who is allowed to do each of these.

export async function leaveRoom(roomId: string): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_room", {
    target_room_id: roomId,
  });
  if (error) {
    console.error("Could not leave room:", error.message);
    return { error: "Couldn't leave the room. Please try again." };
  }
  redirect("/dashboard");
}

export async function removeMember(
  roomId: string,
  userId: string,
): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_room_member", {
    target_room_id: roomId,
    target_user_id: userId,
  });
  if (error) {
    console.error("Could not remove member:", error.message);
    return { error: "Couldn't remove them. Refresh and try again." };
  }
  revalidatePath(`/room/${roomId}`);
  return {};
}

export async function changeInviteCode(roomId: string): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_invite_code", {
    target_room_id: roomId,
  });
  if (error) {
    console.error("Could not change invite code:", error.message);
    return { error: "Couldn't change the code. Refresh and try again." };
  }
  revalidatePath(`/room/${roomId}`);
  return {};
}
