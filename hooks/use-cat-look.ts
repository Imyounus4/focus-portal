"use client";

import { useState } from "react";
import type { CatLook } from "@/lib/cats";
import { createClient } from "@/utils/supabase/client";

/** The user's own cat. Changes show at once, and go back if saving fails. */
export function useCatLook(userId: string, initialLook: CatLook) {
  const [look, setLook] = useState(initialLook);
  const [error, setError] = useState<string>();

  async function changeLook(next: CatLook) {
    const previous = look;
    setLook(next);
    setError(undefined);
    const { error: saveError } = await createClient()
      .from("cats")
      .upsert({ user_id: userId, ...next });
    if (!saveError) return;
    console.error("Could not save cat:", saveError.message);
    // Leaves a newer choice alone if they have already tapped another.
    setLook((current) => (current === next ? previous : current));
    setError("Couldn't save your cat. Please try again.");
  }

  return { look, error, changeLook };
}
