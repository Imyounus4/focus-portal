"use client";

import { useId, useState } from "react";
import { useRoomRecaps } from "@/hooks/use-room-recaps";
import { RecapList } from "./recap-list";
import { card } from "./styles";

type RecapFeedProps = { roomId: string; currentUserId: string };

/** The user's own study logs, plus everyone else's once they ask for them. */
export function RecapFeed({ roomId, currentUserId }: RecapFeedProps) {
  const [showsFriends, setShowsFriends] = useState(false);
  const { mine, everyone, hasError, reload, remove } = useRoomRecaps(
    roomId,
    currentUserId,
  );
  const hintId = useId();

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Study logs</h2>
      <div className={`${card} flex flex-col gap-1 py-3!`}>
        <button
          type="button"
          role="switch"
          aria-checked={showsFriends}
          aria-describedby={hintId}
          onClick={() => setShowsFriends(!showsFriends)}
          className="group flex min-h-12 touch-manipulation items-center justify-between gap-4 text-left font-bold"
        >
          From Friends
          <span
            aria-hidden="true"
            className="flex h-8 w-14 shrink-0 items-center rounded-full border border-line bg-line p-1 transition-colors group-aria-checked:bg-accent motion-reduce:transition-none"
          >
            <span className="size-6 rounded-full bg-foreground transition-transform group-aria-checked:translate-x-5.5 group-aria-checked:bg-accent-ink motion-reduce:transition-none" />
          </span>
        </button>
        <p id={hintId} className="text-sm text-muted">
          {showsFriends
            ? "Showing study logs from everyone in the group."
            : "Showing only your study logs. Toggle 'From Friends' to see quizzes and notes from the group."}
        </p>
      </div>
      <RecapList
        recaps={showsFriends ? everyone : mine}
        hasError={hasError}
        onRetry={() => void reload()}
        currentUserId={currentUserId}
        onDeleted={remove}
        emptyText={
          showsFriends
            ? "Nobody has saved a session yet."
            : "You haven't saved a session in this room yet."
        }
      />
    </section>
  );
}
