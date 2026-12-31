"use client";

import { useCallback, useEffect, useState } from "react";
import { loadDisplayNames } from "@/lib/display-names";
import type { Recap } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { openRoomChannel } from "@/utils/supabase/room-channel";

export const RECAP_LIMIT = 20;

export type FeedRecap = Recap & { authorName: string };

async function withAuthors(recaps: Recap[]): Promise<FeedRecap[]> {
  const names = await loadDisplayNames(recaps.map((recap) => recap.user_id));
  return recaps.map((recap) => ({
    ...recap,
    authorName: names.get(recap.user_id) ?? "Former member",
  }));
}

function mergeRecaps(current: FeedRecap[], incoming: FeedRecap[]) {
  const byId = new Map(
    [...current, ...incoming].map((recap) => [recap.id, recap]),
  );
  return [...byId.values()].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

/**
 * The room's latest recaps, newest first, or null until they load. The user's
 * own are loaded separately, so a busy room can't push them off the list.
 */
export function useRoomRecaps(roomId: string, currentUserId: string) {
  const [recaps, setRecaps] = useState<FeedRecap[] | null>(null);
  const [hasError, setHasError] = useState(false);

  const reload = useCallback(async () => {
    const latest = () =>
      createClient()
        .from("recaps")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .limit(RECAP_LIMIT);
    const [own, all] = await Promise.all([
      latest().eq("user_id", currentUserId),
      latest(),
    ]);
    const error = own.error ?? all.error;
    if (error) {
      console.error("Could not load recaps:", error.message);
      setHasError(true);
      return;
    }
    const loaded = await withAuthors([
      ...(own.data ?? []),
      ...(all.data ?? []),
    ]);
    setRecaps((current) => mergeRecaps(current ?? [], loaded));
    setHasError(false);
  }, [roomId, currentUserId]);

  useEffect(() => {
    const close = openRoomChannel({
      name: `room-recaps:${roomId}`,
      reload: () => void reload(),
      listen: (channel) =>
        channel.on<Recap>(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "recaps",
            filter: `room_id=eq.${roomId}`,
          },
          async ({ new: recap }) => {
            const added = await withAuthors([recap]);
            setRecaps((current) => mergeRecaps(current ?? [], added));
          },
        ),
    });

    // iOS drops the connection in the background, so catch up on return.
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void reload();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      close();
    };
  }, [roomId, reload]);

  return {
    mine:
      recaps
        ?.filter((recap) => recap.user_id === currentUserId)
        .slice(0, RECAP_LIMIT) ?? null,
    everyone: recaps?.slice(0, RECAP_LIMIT) ?? null,
    hasError,
    reload,
  };
}
