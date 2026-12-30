import { createClient } from "@/utils/supabase/client";

/**
 * Looks up names by user id. People who have left the room are missing from the
 * result, because their profiles can no longer be read.
 */
export async function loadDisplayNames(
  userIds: string[],
): Promise<Map<string, string>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return new Map();

  const { data, error } = await createClient()
    .from("profiles")
    .select("id, display_name")
    .in("id", ids);
  if (error) console.error("Could not load names:", error.message);

  return new Map(
    data?.map((profile) => [
      profile.id,
      profile.display_name || "Unnamed member",
    ]),
  );
}
