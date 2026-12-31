"use client";

import { useCallback, useEffect, useState } from "react";
import type { GroupParticipant, GroupSession } from "@/types/database";
import { createClient } from "@/utils/supabase/client";
import { openRoomChannel } from "@/utils/supabase/room-channel";

type ParticipantsByUser = Record<string, GroupParticipant>;

function isNewer(
  row: { updated_at: string },
  existing: { updated_at: string } | null | undefined,
): boolean {
  return (
    !existing || Date.parse(row.updated_at) >= Date.parse(existing.updated_at)
  );
}

function mergeParticipants(
  current: ParticipantsByUser,
  rows: GroupParticipant[],
): ParticipantsByUser {
  const next = { ...current };
  for (const row of rows) {
    if (isNewer(row, next[row.user_id])) next[row.user_id] = row;
  }
  return next;
}

/** The room's group session and who joined it, kept in sync through Realtime. */
export function useGroupSession(roomId: string) {
  const [session, setSession] = useState<GroupSession | null>(null);
  const [participants, setParticipants] = useState<ParticipantsByUser>({});
  const [isLoaded, setIsLoaded] = useState(false);

  const applySession = useCallback((row: GroupSession) => {
    setSession((current) => (isNewer(row, current) ? row : current));
  }, []);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const [sessions, joined] = await Promise.all([
      supabase
        .from("group_sessions")
        .select("*")
        .eq("room_id", roomId)
        .maybeSingle(),
      supabase.from("group_participants").select("*").eq("room_id", roomId),
    ]);
    const error = sessions.error ?? joined.error;
    if (error) {
      // Leaves the panel hidden. The room's own timers still work.
      console.error("Could not load the group session:", error.message);
      return;
    }
    if (sessions.data) applySession(sessions.data);
    if (joined.data) {
      const rows = joined.data;
      setParticipants((current) => mergeParticipants(current, rows));
    }
    setIsLoaded(true);
  }, [roomId, applySession]);

  useEffect(() => {
    const filter = `room_id=eq.${roomId}`;
    const close = openRoomChannel({
      name: `room-group:${roomId}`,
      reload: () => void reload(),
      listen: (channel) =>
        channel
          .on<GroupSession>(
            "postgres_changes",
            { event: "*", schema: "public", table: "group_sessions", filter },
            (payload) => {
              if (payload.eventType !== "DELETE") applySession(payload.new);
            },
          )
          .on<GroupParticipant>(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "group_participants",
              filter,
            },
            (payload) => {
              if (payload.eventType === "DELETE") return;
              const row = payload.new;
              setParticipants((current) => mergeParticipants(current, [row]));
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
  }, [roomId, applySession, reload]);

  return {
    isLoaded,
    /** The last session's settings are kept, to start the next one with. */
    lastSession: session,
    session: session && !session.ended_at ? session : null,
    participants: Object.values(participants).filter(
      (row) => row.session_id === session?.id && row.outcome !== "removed",
    ),
    reload,
  };
}
