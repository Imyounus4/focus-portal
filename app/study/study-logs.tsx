"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { RecapList } from "@/components/recap-list";
import { card } from "@/components/styles";
import { useMyRecaps } from "@/hooks/use-my-recaps";

type StudyLogsProps = {
  userId: string;
  onDeleted: (id: string) => void;
};

function Logs({ userId, onDeleted }: StudyLogsProps) {
  const { recaps, hasError, reload, remove } = useMyRecaps(userId);
  return (
    <RecapList
      recaps={recaps}
      hasError={hasError}
      onRetry={() => void reload()}
      currentUserId={userId}
      // Quizzes are under their topics.
      hasKits={false}
      onDeleted={(id) => {
        remove(id);
        onDeleted(id);
      }}
      emptyText="Nothing yet. Finish a session to save your first one."
    />
  );
}

/** Every recent session with its note, solo and from rooms. Loads when opened. */
export function StudyLogs(props: StudyLogsProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <section className="flex flex-col gap-3">
      <h2>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className={`${card} flex min-h-16 w-full touch-manipulation items-center justify-between gap-3 py-3! text-left text-lg font-semibold`}
        >
          Your study logs
          <ChevronRight
            className={`size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
            aria-hidden="true"
          />
        </button>
      </h2>
      {isOpen && <Logs {...props} />}
    </section>
  );
}
