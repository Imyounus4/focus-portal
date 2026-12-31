import { cache } from "react";
import type { MemberNames } from "@/types/database";
import { createClient } from "@/utils/supabase/server";

/** The user's own names, null if not chosen yet, or "error". */
export const loadMemberNames = cache(
  async (userId: string): Promise<MemberNames | null | "error"> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("member_names")
      .select("user_id, first_name, last_name, preferred_name")
      .eq("user_id", userId)
      .maybeSingle();
    if (!error) return data;
    console.error("Could not load names:", error.message);
    return "error";
  },
);
