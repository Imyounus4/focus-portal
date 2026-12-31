"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  // What changed live while a reload was on its way, so its older answer can't
  // drop a new recap or bring back a deleted one.
  const arrived = useRef<FeedRecap[]>([]);
  const removedIds = useRef(new Set<string>());

  const remove = useCallback((id: string) => {
    removedIds.current.add(id);
    setRecaps((current) => current?.filter((recap) => recap.id !== id) ?? null);
  }, []);

  const reload = useCallback(async () => {
    arrived.current = [];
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
    // Replaces the list, so recaps deleted by others while away disappear.
    setRecaps(
      mergeRecaps(loaded, arrived.current).filter(
        (recap) => !removedIds.current.has(recap.id),
      ),
    );
    setHasError(false);
  }, [roomId, currentUserId]);

  useEffect(() => {
    const close = openRoomChannel({
      name: `room-recaps:${roomId}`,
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
              const added = await withAuthors([recap]);
              arrived.current.push(...added);
              setRecaps((current) => mergeRecaps(current ?? [], added));
            },
          )
          // Deletes can't be filtered by room, and only say which id has gone.
          .on<Recap>(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "recaps" },
            ({ old }) => {
              if (old.id) remove(old.id);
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
  }, [roomId, reload, remove]);

  return {
    mine:
      recaps
        ?.filter((recap) => recap.user_id === currentUserId)
        .slice(0, RECAP_LIMIT) ?? null,
    everyone: recaps?.slice(0, RECAP_LIMIT) ?? null,
    hasError,
    reload,
    remove,
  };
}
