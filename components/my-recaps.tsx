"use client";

import { memo } from "react";
import { useMyRecaps } from "@/hooks/use-my-recaps";
import { RecapList } from "./recap-list";

type MyRecapsProps = {
  userId: string;
  /** How many sessions have been saved on this page, to load the new ones. */
  savedCount: number;
};

/** The user's own study logs. Memoized, so the timer's tick doesn't redraw it. */
export const MyRecaps = memo(function MyRecaps({
  userId,
  savedCount,
}: MyRecapsProps) {
  const { recaps, hasError, reload, remove } = useMyRecaps(userId, savedCount);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Your study logs</h2>
      <RecapList
        recaps={recaps}
        hasError={hasError}
        onRetry={() => void reload()}
        currentUserId={userId}
        onDeleted={remove}
        emptyText="Nothing yet. Finish a session to save your first one."
      />
    </section>
  );
});
