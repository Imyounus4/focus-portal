"use client";

import { useCallback, useEffect, useState } from "react";
import type { Recap } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { openRoomChannel } from "@/utils/supabase/room-channel";

const RECAP_LIMIT = 20;

export type FeedRecap = Recap & { authorName: string };

/** Adds author names. People who left the room have profiles we can't read. */
async function withAuthors(recaps: Recap[]): Promise<FeedRecap[]> {
  const ids = [...new Set(recaps.map((recap) => recap.user_id))];
  if (ids.length === 0) return [];

  const { data, error } = await createClient()
    .from("profiles")
    .select("id, display_name")
    .in("id", ids);
  if (error) console.error("Could not load names:", error.message);

  const names = new Map(data?.map(({ id, display_name }) => [id, display_name]));
  return recaps.map((recap) => ({
    ...recap,
    authorName: names.get(recap.user_id) || "Former member",
  }));
}

function mergeRecaps(current: FeedRecap[], incoming: FeedRecap[]) {
  const byId = new Map(
    [...current, ...incoming].map((recap) => [recap.id, recap]),
  );
  return [...byId.values()]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, RECAP_LIMIT);
}

/** The room's latest recaps, newest first, or null until they load. */
export function useRoomRecaps(roomId: string) {
  const [recaps, setRecaps] = useState<FeedRecap[] | null>(null);
  const [hasError, setHasError] = useState(false);

  const reload = useCallback(async () => {
    const { data, error } = await createClient()
      .from("recaps")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(RECAP_LIMIT);
    if (error) {
      console.error("Could not load recaps:", error.message);
      setHasError(true);
      return;
    }
    const loaded = await withAuthors(data);
    setRecaps((current) => mergeRecaps(current ?? [], loaded));
    setHasError(false);
  }, [roomId]);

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

  return { recaps, hasError, reload };
}
