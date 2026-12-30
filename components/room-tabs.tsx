"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

const TABS = [
  { id: "timers", label: "Timers" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "recaps", label: "Recaps" },
] as const;

export type RoomTab = (typeof TABS)[number]["id"];

type RoomTabsProps = {
  active: RoomTab;
  onChange: (tab: RoomTab) => void;
  panels: Record<RoomTab, ReactNode>;
};

export function RoomTabs({ active, onChange, panels }: RoomTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const current = TABS.findIndex((tab) => tab.id === active);
    const next = (current + step + TABS.length) % TABS.length;
    onChange(TABS[next].id);
    listRef.current?.querySelectorAll("button")[next].focus();
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        ref={listRef}
        role="tablist"
        aria-label="Room sections"
        onKeyDown={handleKeyDown}
        className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1"
      >
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={active === id}
            aria-controls={`panel-${id}`}
            tabIndex={active === id ? 0 : -1}
            onClick={() => onChange(id)}
            className="min-h-12 touch-manipulation rounded-xl px-1 text-sm font-semibold text-muted transition-colors hover:text-foreground aria-selected:bg-line aria-selected:text-foreground sm:text-base"
          >
            {label}
          </button>
        ))}
      </div>
      {/* Hidden panels stay mounted, so they keep updating live. */}
      {TABS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`panel-${id}`}
          aria-labelledby={`tab-${id}`}
          hidden={active !== id}
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
