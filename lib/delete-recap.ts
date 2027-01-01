import { createClient } from "@/utils/supabase/client";
import { announceCardsChanged } from "./cards-changed";
import type { FormState } from "./form-state";

const DELETED_EVENT = "recap-deleted";

/** Deletes one of the user's own study logs. The database checks it is theirs. */
export async function deleteRecap(id: string): Promise<FormState> {
  const { data, error } = await createClient()
    .from("recaps")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) {
    console.error("Could not delete recap:", error?.message ?? "no match");
    return {
      error: `Couldn't delete it. Refresh and try again.${error?.code ? ` (Code ${error.code})` : ""}`,
    };
  }
  window.dispatchEvent(new Event(DELETED_EVENT));
  announceCardsChanged();
  return {};
}

/** For totals elsewhere on the page. Returns a function that stops listening. */
export function onRecapDeleted(listener: () => void): () => void {
  window.addEventListener(DELETED_EVENT, listener);
  return () => window.removeEventListener(DELETED_EVENT, listener);
}
