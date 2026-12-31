"use client";

import { useSyncExternalStore } from "react";

export type GraphicsMode = "rich" | "low-power";

const KEY = "focus-portal:graphics-mode";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();
/** Used when storage is turned off, so the switch still works for this visit. */
let unsavedChoice: GraphicsMode | null = null;

function savedMode(): GraphicsMode | null {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "rich" || saved === "low-power") return saved;
  } catch {
    // Falls through to the choice made on this visit.
  }
  return unsavedChoice;
}

/** Until someone chooses, their device's Reduce Motion setting decides. */
function currentMode(): GraphicsMode {
  return (
    savedMode() ??
    (window.matchMedia(REDUCED_MOTION).matches ? "low-power" : "rich")
  );
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  listeners.add(listener);
  media.addEventListener("change", listener);
  // Another tab changed it.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
    window.removeEventListener("storage", listener);
  };
}

function setMode(mode: GraphicsMode) {
  unsavedChoice = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Still applies until the page closes.
  }
  listeners.forEach((listener) => listener());
}

/** `mode` is null in the server render, which can't know the device. */
export function useGraphicsMode() {
  const mode = useSyncExternalStore<GraphicsMode | null>(
    subscribe,
    currentMode,
    () => null,
  );
  return { mode, setMode };
}
