"use client";

import { useEffect, useState } from "react";

/**
 * The current time, updated every second. This only re-renders the caller; it
 * never touches the network. It is 0 until mounted, to match the server render.
 */
export function useNow(): number {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const firstTick = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    // Browsers pause intervals in the background, so catch up on return.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(firstTick);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return now;
}
