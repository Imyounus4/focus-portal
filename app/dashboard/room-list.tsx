import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CatFigure } from "@/components/cat/cat-body";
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
      <div className="glass flex flex-col items-center gap-3 rounded-3xl p-5 text-center">
        <CatFigure
          look={{ coat: "calico", accessory: "none" }}
          pose="play"
          className="h-32"
        />
        <p className="text-muted">
          No rooms yet. Create one below and share its code with a friend.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line glass overflow-hidden rounded-3xl">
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
