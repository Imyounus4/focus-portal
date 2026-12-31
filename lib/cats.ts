import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cat, CatAccessory, CatCoat, Database } from "@/types/database";

export type CatLook = Pick<Cat, "coat" | "accessory">;
export type CatsByUser = Record<string, CatLook>;

export const COATS: { id: CatCoat; label: string }[] = [
  { id: "ginger", label: "Ginger" },
  { id: "midnight", label: "Midnight" },
  { id: "latte", label: "Latte" },
  { id: "calico", label: "Calico" },
  { id: "silver", label: "Silver" },
  { id: "snow", label: "Snow" },
];

/** `days` is the best streak that unlocks each one. */
export const ACCESSORIES: { id: CatAccessory; label: string; days: number }[] =
  [
    { id: "none", label: "Nothing", days: 0 },
    { id: "bell", label: "Bell", days: 1 },
    { id: "bow", label: "Bow", days: 3 },
    { id: "scarf", label: "Scarf", days: 7 },
    { id: "glasses", label: "Glasses", days: 14 },
    { id: "crown", label: "Crown", days: 30 },
  ];

/** The cat everyone in a room shares. */
export const ROOM_CAT: CatLook = { coat: "ginger", accessory: "bell" };
export const ROOM_CAT_NAME = "Mochi";

/** A number that is always the same for the same person. */
export function personNumber(userId: string): number {
  return Array.from(userId).reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

/** People who haven't picked a cat still get different ones. */
export function defaultCat(userId: string): CatLook {
  return {
    coat: COATS[personNumber(userId) % COATS.length].id,
    accessory: "none",
  };
}

/** The cats these people have picked. Cats are extras, so errors aren't fatal. */
export async function loadCats(
  supabase: SupabaseClient<Database>,
  userIds: string[],
): Promise<CatsByUser> {
  const { data, error } = await supabase
    .from("cats")
    .select("user_id, coat, accessory")
    .in("user_id", userIds);
  if (error) console.error("Could not load cats:", error.message);
  return Object.fromEntries(
    data?.map(({ user_id, coat, accessory }) => [
      user_id,
      { coat, accessory },
    ]) ?? [],
  );
}
