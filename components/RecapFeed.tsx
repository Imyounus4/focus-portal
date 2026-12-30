"use client";

import { useNow } from "@/hooks/use-now";
import { useRoomRecaps } from "@/hooks/use-room-recaps";
import { RecapCard } from "./recap-card";
import { secondaryButton } from "./styles";

const ONE_MINUTE = 60_000;

export function RecapFeed({ roomId }: { roomId: string }) {
  const { recaps, hasError, reload } = useRoomRecaps(roomId);
  const now = useNow(ONE_MINUTE);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Session recaps</h2>
      {!recaps && !hasError && <p className="text-muted">Loading recaps…</p>}
      {!recaps && hasError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-danger">
            Couldn&apos;t load the recaps.
          </p>
          <button
            type="button"
            onClick={() => void reload()}
            className={secondaryButton}
          >
            Try Again
          </button>
        </div>
      )}
      {recaps?.length === 0 && (
        <p className="text-muted">
          No recaps yet. Finish a session to share the first one.
        </p>
      )}
      {recaps && recaps.length > 0 && (
        <ul className="flex flex-col gap-3">
          {recaps.map((recap) => (
            <RecapCard key={recap.id} recap={recap} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}
