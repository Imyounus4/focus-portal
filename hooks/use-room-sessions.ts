"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import type { FocusSession } from "@/types/database";
import { createClient } from "@/utils/supabase/client";

export type SessionsByUser = Record<string, FocusSession>;
type LoadStatus = "loading" | "ready" | "error";

/** Keeps the newest version of each row, whatever order they arrive in. */
function mergeRows(
  current: SessionsByUser,
  rows: FocusSession[],
): SessionsByUser {
  const next = { ...current };
  for (const row of rows) {
    const existing = next[row.user_id];
    if (
      !existing ||
      Date.parse(row.updated_at) >= Date.parse(existing.updated_at)
    ) {
      next[row.user_id] = row;
    }
  }
  return next;
}

/** The room's session rows, kept in sync through Supabase Realtime. */
export function useRoomSessions(roomId: string) {
  const [sessions, setSessions] = useState<SessionsByUser>({});
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [isDisconnected, setIsDisconnected] = useState(false);

  const applyRow = useCallback((row: FocusSession) => {
    setSessions((current) => mergeRows(current, [row]));
  }, []);

  const reload = useCallback(async () => {
    const { data, error } = await createClient()
      .from("sessions")
      .select("*")
      .eq("room_id", roomId);
    if (error) {
      console.error("Could not load timers:", error.message);
      // Keep showing timers we already have; only a first load can fail.
      setLoadStatus((status) => (status === "ready" ? status : "error"));
      return;
    }
    setSessions((current) => mergeRows(current, data));
    setLoadStatus("ready");
  }, [roomId]);

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | undefined;
    let isActive = true;

    async function subscribe() {
      // Without the user's token, RLS would silently filter out every change.
      await supabase.realtime.setAuth();
      if (!isActive) return;
      void reload();

      channel = supabase
        .channel(`room-timers:${roomId}`)
        .on<FocusSession>(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "sessions",
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => {
            if (payload.eventType !== "DELETE") {
              applyRow(payload.new);
              return;
            }
            // With RLS on, a deleted row arrives with nothing but its id.
            const deletedId = payload.old.id;
            setSessions((current) =>
              Object.fromEntries(
                Object.entries(current).filter(
                  ([, session]) => session.id !== deletedId,
                ),
              ),
            );
          },
        )
        // Changes only start flowing at this point, which is later than
        // SUBSCRIBED. Reload to pick up anything missed before it, including
        // after a reconnect.
        .on("system", {}, (message) => {
          if (message.extension !== "postgres_changes") return;
          setIsDisconnected(message.status !== "ok");
          if (message.status === "ok") void reload();
        })
        .subscribe((status) => {
          if (isActive && status !== "SUBSCRIBED") setIsDisconnected(true);
        });
    }

    void subscribe();

    return () => {
      isActive = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [roomId, applyRow, reload]);

  return { sessions, loadStatus, isDisconnected, applyRow, reload };
}
