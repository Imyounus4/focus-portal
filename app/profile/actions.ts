"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { isCalendarDate, MAX_GOAL_LENGTH } from "@/lib/goal";
import { createClient } from "@/utils/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");
  return { supabase, user };
}

export async function saveGoal(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const title = String(formData.get("title") ?? "").trim();
  const targetDate = String(formData.get("target_date") ?? "");
  if (!title) return { error: "Enter your goal." };
  if (title.length > MAX_GOAL_LENGTH) {
    return { error: `Keep your goal to ${MAX_GOAL_LENGTH} characters.` };
  }
  if (!isCalendarDate(targetDate)) return { error: "Choose a target date." };

  const { supabase, user } = await requireUser();
  // Leaves started_at alone, so editing a goal doesn't restart it.
  const { error } = await supabase
    .from("goals")
    .upsert({ user_id: user.id, title, target_date: targetDate });
  if (error) {
    console.error("Could not save goal:", error.message);
    return { error: "Couldn't save your goal. Please try again." };
  }
  revalidatePath("/profile");
  revalidatePath("/study");
  return {};
}

export async function removeGoal(): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("user_id", user.id);
  if (error) {
    console.error("Could not remove goal:", error.message);
    return { error: "Couldn't remove your goal. Please try again." };
  }
  revalidatePath("/profile");
  revalidatePath("/study");
  return {};
}
