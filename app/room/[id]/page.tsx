import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RecapFeed } from "@/components/RecapFeed";
import { RoomLeaderboard } from "@/components/RoomLeaderboard";
import { RoomTimers } from "@/components/RoomTimers";
import { ConfirmAction } from "@/components/confirm-action";
import { NamesGate } from "@/components/names/names-gate";
import { loadCats } from "@/lib/cats";
import { loadRoomMembers } from "@/lib/room-members";
import { isUuid } from "@/lib/uuid";
import { createClient } from "@/utils/supabase/server";
import { changeInviteCode, leaveRoom } from "./actions";
import { CopyInviteCode } from "./copy-invite-code";
import { MemberList } from "./member-list";

export const metadata: Metadata = { title: "Room" };

export default async function RoomPage({ params }: PageProps<"/room/[id]">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/room/${id}`);

  const { data: room, error } = await supabase
    .from("rooms")
    .select("id, name, invite_code, created_by")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load room: ${error.message}`);
  if (!room) notFound();

  const members = await loadRoomMembers(supabase, room.id);
  const cats = await loadCats(
    supabase,
    members?.map((member) => member.id) ?? [],
  );
  const isOwner = room.created_by === user.id;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <Link
        href="/dashboard"
        className="inline-flex min-h-12 items-center gap-2 self-start font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Dashboard
      </Link>

      <header className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight wrap-anywhere">
          {room.name}
        </h1>
        <div className="flex flex-wrap items-end gap-3">
          <CopyInviteCode code={room.invite_code} />
          {isOwner && (
            <ConfirmAction
              trigger="Change Code"
              title="Change the invite code?"
              body="The current code will stop working. Everyone already in the room stays."
              confirmLabel="Change Code"
              action={changeInviteCode.bind(null, room.id)}
            />
          )}
        </div>
      </header>

      <RoomTimers
        roomId={room.id}
        currentUserId={user.id}
        isOwner={isOwner}
        members={members ?? []}
        cats={cats}
        leaderboard={
          <RoomLeaderboard roomId={room.id} currentUserId={user.id} />
        }
        recaps={<RecapFeed roomId={room.id} />}
      />

      <MemberList
        members={members}
        roomId={room.id}
        ownerId={room.created_by}
        currentUserId={user.id}
      />

      <ConfirmAction
        trigger="Leave Room"
        title={`Leave ${room.name}?`}
        body={
          isOwner
            ? "The person who has been here longest becomes the owner. You'll need the invite code to come back."
            : "You'll need the invite code to come back."
        }
        confirmLabel="Leave Room"
        confirmVariant="danger"
        action={leaveRoom.bind(null, room.id)}
      />
      <NamesGate userId={user.id} />
    </main>
  );
}
