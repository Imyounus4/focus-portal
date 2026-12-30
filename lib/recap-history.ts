import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Recap } from "@/types/database";

// Supabase returns at most 1000 rows per request by default.
const PAGE_SIZE = 1000;
const HISTORY_DAYS = 366;

export type RecapHistoryRow = Pick<
  Recap,
  "id" | "user_id" | "duration_minutes" | "created_at"
>;

/** A year of recaps for one room or one user, or null if loading fails. */
export async function loadRecapHistory(
  supabase: SupabaseClient<Database>,
  column: "room_id" | "user_id",
  value: string,
): Promise<RecapHistoryRow[] | null> {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000);
  const rows: RecapHistoryRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("recaps")
      .select("id, user_id, duration_minutes, created_at")
      .eq(column, value)
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) {
      console.error("Could not load recap history:", error.message);
      return null;
    }
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}
