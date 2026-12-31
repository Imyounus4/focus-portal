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

export function GraphicsModeToggle() {
  const { mode, setMode } = useGraphicsMode();
  const isLowPower = mode === "low-power";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLowPower}
      aria-label="Low Power graphics"
      disabled={!mode}
      onClick={() => setMode(isLowPower ? "rich" : "low-power")}
      // The ::after makes the tap area 44px tall without a bulky pill.
      className="relative inline-flex h-7 touch-manipulation items-center gap-1 rounded-full border border-line bg-line/30 px-2.5 text-xs font-bold whitespace-nowrap text-muted after:absolute after:-inset-y-2 after:inset-x-0 hover:text-foreground"
    >
      <span aria-hidden="true">{isLowPower ? "🔋" : "⚡"}</span>
      {isLowPower ? "Low Power" : "Rich"}
    </button>
  );
}
