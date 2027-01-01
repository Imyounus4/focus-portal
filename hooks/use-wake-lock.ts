"use client";

import { useEffect } from "react";

/** Keeps the screen on while active, where the device allows it. */
export function useWakeLock(isActive: boolean) {
  useEffect(() => {
    if (!isActive || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let isOver = false;

    async function request() {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (isOver) void next.release();
        else lock = next;
      } catch {
        // Refused, often because the battery is low. The timer doesn't need it.
      }
    }

    void request();
    // The browser lets go of it whenever the page is hidden.
    document.addEventListener("visibilitychange", request);
    return () => {
      isOver = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [isActive]);
}
