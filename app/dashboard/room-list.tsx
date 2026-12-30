import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Room } from "@/types/database";

type RoomListProps = { rooms: Pick<Room, "id" | "name">[] | null };

export function RoomList({ rooms }: RoomListProps) {
  if (!rooms) {
    return (
      <p role="alert" className="text-danger">
        Couldn&apos;t load rooms. Refresh to try again.
      </p>
    );
  }
  if (rooms.length === 0) {
    return (
      <p className="text-muted">
        No rooms yet. Create one above and share its code with a friend.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {rooms.map((room) => (
        <li key={room.id}>
          <Link
            href={`/room/${room.id}`}
            className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 -outline-offset-2 hover:bg-line/40 active:bg-line"
          >
            <span className="min-w-0 truncate font-medium">{room.name}</span>
            <ChevronRight
              className="size-5 shrink-0 text-muted"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
