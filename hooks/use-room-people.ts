"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UNNAMED_MEMBER, type RoomPerson } from "@/lib/room-members";
import { createClient } from "@/utils/supabase/client";
import type { SessionsByUser } from "./use-room-sessions";

/**
 * The room's members, plus anyone who joined since the page loaded and whose
 * timer has just arrived through Realtime.
 */
export function useRoomPeople(
  members: RoomPerson[],
  sessions: SessionsByUser,
): RoomPerson[] {
  const router = useRouter();
  const [newcomers, setNewcomers] = useState<Record<string, RoomPerson>>({});

  // Someone who left keeps a stopped row, so only active timers count here.
  const memberIds = new Set(members.map((member) => member.id));
  const unlistedIds = Object.values(sessions)
    .filter((s) => s.status !== "stopped" && !memberIds.has(s.user_id))
    .map((s) => s.user_id);
  const missingIds = unlistedIds
    .filter((id) => !newcomers[id])
    .sort()
    .join(",");

  useEffect(() => {
    if (!missingIds) return;
    let isActive = true;

    async function loadNewcomers() {
      const { data, error } = await createClient()
        .from("profiles")
        .select("id, display_name, avatar_url, is_pro")
        .in("id", missingIds.split(","));
      if (error) console.error("Could not load names:", error.message);
      if (!isActive || !data?.length) return;

      const people = data.map((profile) => ({
        id: profile.id,
        name: profile.display_name || UNNAMED_MEMBER,
        avatarUrl: profile.avatar_url,
        isPro: profile.is_pro === true,
      }));
      setNewcomers((current) => ({
        ...current,
        ...Object.fromEntries(people.map((person) => [person.id, person])),
      }));
      // Brings the server-rendered member list up to date as well.
      router.refresh();
    }

    void loadNewcomers();
    return () => {
      isActive = false;
    };
  }, [missingIds, router]);

  return [
    ...members,
    ...unlistedIds.flatMap((id) => newcomers[id] ?? []),
  ];
}
