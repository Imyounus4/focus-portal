"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { RECAP_LIMIT, type FeedRecap } from "./use-room-recaps";

/**
 * The user's latest recaps, solo and from every room, or null until they load.
 * Loads again whenever `savedCount` changes.
 */
export function useMyRecaps(userId: string, savedCount: number) {
  const [recaps, setRecaps] = useState<FeedRecap[] | null>(null);
  const [hasError, setHasError] = useState(false);

  const reload = useCallback(async () => {
    const { data, error } = await createClient()
      .from("recaps")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(RECAP_LIMIT);
    setHasError(!!error);
    if (error) console.error("Could not load recaps:", error.message);
    else setRecaps(data.map((recap) => ({ ...recap, authorName: "You" })));
  }, [userId]);

  useEffect(() => {
    // Waits a tick so the first render finishes before anything changes.
    const load = setTimeout(() => void reload(), 0);
    return () => clearTimeout(load);
  }, [reload, savedCount]);

  const remove = (id: string) =>
    setRecaps((current) => current?.filter((recap) => recap.id !== id) ?? null);

  return { recaps, hasError, reload, remove };
}
