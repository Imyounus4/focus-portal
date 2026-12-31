import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export const MAX_NAME_LENGTH = 40;

export function fallbackDisplayName(user: User): string {
  const name: unknown = user.user_metadata.display_name;
  if (typeof name === "string" && name.trim()) return name.trim();
  return user.email?.split("@")[0] || "Friend";
}

/** Creates the user's profile row if a database trigger hasn't already. */
export async function ensureProfile(
  supabase: SupabaseClient<Database>,
  user: User,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .upsert(
      { id: user.id, display_name: fallbackDisplayName(user) },
      { onConflict: "id", ignoreDuplicates: true },
    );
  // Not fatal: pages fall back to the name in the user's auth metadata.
  if (error) console.error("Could not create profile:", error.message);
}
