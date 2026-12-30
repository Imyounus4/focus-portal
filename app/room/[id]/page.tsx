import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { card } from "@/components/styles";
import { ConfirmAction } from "@/components/confirm-action";
import { createClient } from "@/utils/supabase/server";
import { changeInviteCode, leaveRoom } from "./actions";
import { CopyInviteCode } from "./copy-invite-code";
import { MemberList } from "./member-list";

export const metadata: Metadata = { title: "Room" };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RoomPage({ params }: PageProps<"/room/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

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

      {/* Day 4: live timer, synced through Realtime on public.sessions. */}
      <section className={`${card} flex flex-col gap-3`}>
        <h2 className="text-lg font-semibold">Live timer</h2>
        <p
          className="py-6 text-center font-mono text-6xl font-bold text-muted tabular-nums sm:text-7xl"
          aria-hidden="true"
        >
          00:00
        </p>
        <p className="text-center text-muted">
          Coming soon: focus alongside everyone in this room.
        </p>
      </section>

      {/* Day 5: recap feed, summarized server-side through /api/recap. */}
      <section className={`${card} flex flex-col gap-3`}>
        <h2 className="text-lg font-semibold">Session recaps</h2>
        <p className="text-muted">
          Coming soon: AI summaries of each finished session will appear here.
        </p>
      </section>

      <MemberList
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
    </main>
  );
}
