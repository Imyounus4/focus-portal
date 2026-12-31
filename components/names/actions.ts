"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form-state";
import { MAX_LEGAL_NAME_LENGTH, MAX_NAME_LENGTH } from "@/lib/profile";
import { createClient } from "@/utils/supabase/server";

export type NamesFormState = FormState & {
  /** What was typed, so an error doesn't clear the form. */
  values?: { first: string; last: string; preferred: string };
};

export async function saveNames(
  _state: NamesFormState,
  formData: FormData,
): Promise<NamesFormState> {
  const read = (field: string) => String(formData.get(field) ?? "").trim();
  const values = {
    first: read("first_name"),
    last: read("last_name"),
    preferred: read("preferred_name"),
  };
  if (!values.first || !values.last || !values.preferred) {
    return { values, error: "Fill in all three names." };
  }
  if (
    values.first.length > MAX_LEGAL_NAME_LENGTH ||
    values.last.length > MAX_LEGAL_NAME_LENGTH ||
    values.preferred.length > MAX_NAME_LENGTH
  ) {
    return { values, error: "One of those names is too long." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // The database decides, so two people can't take the same name at once.
  const { data: result, error } = await supabase.rpc("set_my_names", {
    first_name: values.first,
    last_name: values.last,
    preferred_name: values.preferred,
  });
  if (error) {
    console.error("Could not save names:", error.message);
    return { values, error: "Couldn't save your names. Please try again." };
  }
  if (result === "taken") {
    return {
      values,
      error: `Someone already uses "${values.preferred}". Try another preferred name.`,
    };
  }
  revalidatePath("/", "layout");
  return {};
}
