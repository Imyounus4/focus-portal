"use client";

import { useCallback, useEffect, useState } from "react";
import { onRecapDeleted } from "@/lib/delete-recap";
import { loadDisplayNames } from "@/lib/display-names";
import { loadRecapHistory, type RecapHistoryRow } from "@/lib/recap-history";
import type { Recap } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { openRoomChannel } from "@/utils/supabase/room-channel";
import type { LeaderboardRecap } from "@/utils/stats";

type RecapsById = Record<string, LeaderboardRecap>;

/** Adds names, leaving out people who are no longer in the room. */
async function withNames(rows: RecapHistoryRow[]): Promise<RecapsById> {
  const names = await loadDisplayNames(rows.map((row) => row.user_id));
  return Object.fromEntries(
    rows.flatMap((row) => {
      const name = names.get(row.user_id);
      return name ? [[row.id, { ...row, display_name: name }]] : [];
    }),
  );
}

/** Every recap the leaderboard needs, or null until loaded. Updates live. */
export function useRoomRecapStats(roomId: string) {
  const [recaps, setRecaps] = useState<RecapsById | null>(null);
  const [hasError, setHasError] = useState(false);

  const reload = useCallback(async () => {
    const rows = await loadRecapHistory(createClient(), "room_id", roomId);
    if (!rows) {
      setHasError(true);
      return;
    }
    setRecaps(await withNames(rows));
    setHasError(false);
  }, [roomId]);

  useEffect(() => {
    const close = openRoomChannel({
      name: `room-leaderboard:${roomId}`,
      reload: () => void reload(),
      listen: (channel) =>
        channel
          .on<Recap>(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "recaps",
              filter: `room_id=eq.${roomId}`,
            },
            async ({ new: recap }) => {
              const added = await withNames([recap]);
              // Before the first load there is nothing to add to; it will include this.
              setRecaps((current) => current && { ...current, ...added });
            },
          )
          // Deletes can't be filtered by room, and only say which id has gone.
          .on<Recap>(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "recaps" },
            ({ old }) => {
              setRecaps(
                (current) =>
                  current &&
                  Object.fromEntries(
                    Object.entries(current).filter(([id]) => id !== old.id),
                  ),
              );
            },
          ),
    });

    // iOS drops the connection in the background, so catch up on return.
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void reload();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    const stopListening = onRecapDeleted(() => void reload());
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopListening();
      close();
    };
  }, [roomId, reload]);

  return { recaps, hasError, reload };
}
