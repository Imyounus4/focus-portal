"use client";

import { useEffect, useState } from "react";
import { onCardsChanged } from "@/lib/cards-changed";
import { localDate } from "@/lib/goal";
import { createClient } from "@/utils/supabase/client";

/** Kept between pages, so the number doesn't blink on each one. */
let latest = 0;

/** How many flashcards are ready today. 0 when signed out or not known. */
export function useCardsReady(): number {
  const [count, setCount] = useState(latest);

  useEffect(() => {
    let isOver = false;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      let next = 0;
      if (data.session) {
        const result = await supabase.rpc("cards_due", {
          today: localDate(Date.now()),
        });
        // It's an extra, so the menu works without it.
        if (result.error) {
          console.error("Could not count cards:", result.error.message);
        }
        next = result.data ?? 0;
      }
      if (isOver) return;
      latest = next;
      setCount(next);
    }
    void load();
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const stopListening = onCardsChanged(() => void load());
    return () => {
      isOver = true;
      document.removeEventListener("visibilitychange", onVisible);
      stopListening();
    };
  }, []);

  return count;
}
