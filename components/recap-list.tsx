"use client";

import { useNow } from "@/hooks/use-now";
import type { FeedRecap } from "@/hooks/use-room-recaps";
import { deleteRecap } from "@/lib/delete-recap";
import { RecapCard } from "./recap-card";
import { secondaryButton } from "./styles";

const ONE_MINUTE = 60_000;

type RecapListProps = {
  /** Null until loaded. */
  recaps: FeedRecap[] | null;
  hasError: boolean;
  onRetry: () => void;
  emptyText: string;
  currentUserId: string;
  hasKits?: boolean;
  /** Takes a deleted study log off the list. */
  onDeleted: (id: string) => void;
};

export function RecapList({
  recaps,
  hasError,
  onRetry,
  emptyText,
  currentUserId,
  hasKits,
  onDeleted,
}: RecapListProps) {
  const now = useNow(ONE_MINUTE);

  async function handleDelete(id: string) {
    const result = await deleteRecap(id);
    if (!result.error) onDeleted(id);
    return result;
  }

  if (!recaps && hasError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-danger">
          Couldn&apos;t load the study logs.
        </p>
        <button type="button" onClick={onRetry} className={secondaryButton}>
          Try Again
        </button>
      </div>
    );
  }
  if (!recaps) return <p className="text-muted">Loading study logs…</p>;
  if (recaps.length === 0) return <p className="text-muted">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {recaps.map((recap) => (
        <RecapCard
          key={recap.id}
          recap={recap}
          now={now}
          hasKit={hasKits}
          onDelete={
            recap.user_id === currentUserId
              ? () => handleDelete(recap.id)
              : undefined
          }
        />
      ))}
    </ul>
  );
}
