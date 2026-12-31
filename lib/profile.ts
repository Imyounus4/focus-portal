import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** For the preferred name, which is saved as the display name. */
export const MAX_NAME_LENGTH = 40;
/** For the first and last names. */
export const MAX_LEGAL_NAME_LENGTH = 50;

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
      // The name is added by set_my_names, once they have chosen one.
      { id: user.id },
      { onConflict: "id", ignoreDuplicates: true },
    );
  // Not fatal: set_my_names also creates the profile.
  if (error) console.error("Could not create profile:", error.message);
}
