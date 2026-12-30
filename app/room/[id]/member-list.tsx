import { ConfirmAction } from "@/components/confirm-action";
import { card } from "@/components/styles";
import { createClient } from "@/utils/supabase/server";
import { removeMember } from "./actions";

type MemberListProps = {
  roomId: string;
  ownerId: string | null;
  currentUserId: string;
};

async function loadMembers(roomId: string) {
  const supabase = await createClient();
  const members = await supabase
    .from("room_members")
    .select("user_id")
    .eq("room_id", roomId)
    .order("joined_at");
  if (members.error) {
    console.error("Could not load members:", members.error.message);
    return null;
  }

  const ids = members.data.map((member) => member.user_id);
  const profiles = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", ids);
  if (profiles.error) {
    console.error("Could not load names:", profiles.error.message);
  }

  const names = new Map(
    profiles.data?.map((profile) => [profile.id, profile.display_name]),
  );
  return ids.map((id) => ({ id, name: names.get(id) || "Unnamed member" }));
}

export async function MemberList({
  roomId,
  ownerId,
  currentUserId,
}: MemberListProps) {
  const members = await loadMembers(roomId);
  const isOwner = ownerId === currentUserId;

  return (
    <section className={`${card} flex flex-col gap-3`}>
      <h2 className="text-lg font-semibold">Members</h2>
      {!members && (
        <p role="alert" className="text-danger">
          Couldn&apos;t load members. Refresh to try again.
        </p>
      )}
      <ul className="divide-y divide-line">
        {members?.map(({ id, name }) => (
          <li
            key={id}
            className="flex min-h-16 items-center justify-between gap-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">
                {name}
                {id === currentUserId && " (you)"}
              </p>
              {id === ownerId && <p className="text-sm text-muted">Owner</p>}
            </div>
            {isOwner && id !== currentUserId && (
              <ConfirmAction
                trigger="Remove"
                triggerLabel={`Remove ${name}`}
                title={`Remove ${name}?`}
                body="They'll lose access, and the invite code will change so they can't rejoin with the old one."
                confirmLabel="Remove"
                confirmVariant="danger"
                action={removeMember.bind(null, roomId, id)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
