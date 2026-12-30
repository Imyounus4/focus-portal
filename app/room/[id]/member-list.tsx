import { ConfirmAction } from "@/components/confirm-action";
import { card } from "@/components/styles";
import type { RoomPerson } from "@/lib/room-members";
import { removeMember } from "./actions";

type MemberListProps = {
  members: RoomPerson[] | null;
  roomId: string;
  ownerId: string | null;
  currentUserId: string;
};

export function MemberList({
  members,
  roomId,
  ownerId,
  currentUserId,
}: MemberListProps) {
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
