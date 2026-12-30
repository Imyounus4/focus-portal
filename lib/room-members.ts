import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type RoomPerson = {
  id: string;
  name: string;
  avatarUrl: string | null;
  isPro: boolean;
};

export const UNNAMED_MEMBER = "Unnamed member";

/** Everyone in the room, longest-standing first, or null if loading fails. */
export async function loadRoomMembers(
  supabase: SupabaseClient<Database>,
  roomId: string,
): Promise<RoomPerson[] | null> {
  const members = await supabase
    .from("room_members")
    .select("user_id")
    .eq("room_id", roomId)
    .order("joined_at");
  if (members.error) {
    console.error("Could not load members:", members.error.message);
    return null;
  }

  const ids = members.data.map((member) => member.user_id);
  const profiles = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, is_pro")
    .in("id", ids);
  if (profiles.error) {
    console.error("Could not load names:", profiles.error.message);
  }

  const byId = new Map(profiles.data?.map((profile) => [profile.id, profile]));
  return ids.map((id) => ({
    id,
    name: byId.get(id)?.display_name || UNNAMED_MEMBER,
    avatarUrl: byId.get(id)?.avatar_url ?? null,
    isPro: byId.get(id)?.is_pro === true,
  }));
}
