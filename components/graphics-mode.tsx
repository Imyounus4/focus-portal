"use client";

import { useEffect } from "react";
import { useGraphicsMode } from "@/hooks/use-graphics-mode";

/** Tells the stylesheet which mode is on. Lives in the root layout. */
export function GraphicsModeAttribute() {
  const { mode } = useGraphicsMode();
  useEffect(() => {
    if (mode) document.documentElement.dataset.graphics = mode;
  }, [mode]);
  return null;
}

/** A settings row. */
export function GraphicsModeToggle() {
  const { mode, setMode } = useGraphicsMode();
  const isLowPower = mode === "low-power";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLowPower}
      disabled={!mode}
      onClick={() => setMode(isLowPower ? "rich" : "low-power")}
      className="group flex min-h-12 w-full touch-manipulation items-center justify-between gap-4 text-left"
    >
      <span>
        <span className="block font-semibold">Low Power graphics</span>
        <span className="block text-sm text-muted">
          A flat cat instead of 3D, to save battery.
        </span>
      </span>
      <span
        aria-hidden="true"
        className="flex h-8 w-14 shrink-0 items-center rounded-full border border-line bg-line/40 p-1 group-aria-checked:justify-end group-aria-checked:bg-accent"
      >
        <span className="size-6 rounded-full bg-foreground group-aria-checked:bg-accent-ink" />
      </span>
    </button>
  );
}
