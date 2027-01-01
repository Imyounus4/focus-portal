"use client";

import { useEffect, useRef, useState } from "react";
import { bookChime } from "@/lib/chime";

/** How far the sound clock may drift from the real one, in seconds. */
const MAX_DRIFT = 1;

/**
 * Plays a soft chime at `endsAt` (a timestamp, or null for no chime). It is
 * booked ahead on the sound clock, because browsers slow down page timers in
 * background tabs.
 */
export function useChime(endsAt: number | null, isEnabled: boolean) {
  const contextRef = useRef<AudioContext | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Browsers only allow sound after a tap. Any tap will do, so this still works
  // when the page is refreshed halfway through.
  useEffect(() => {
    if (!isEnabled) return;
    const unlock = () => {
      try {
        contextRef.current ??= new AudioContext();
      } catch {
        return; // No sound on this device.
      }
      void contextRef.current.resume().catch(() => {});
      setIsUnlocked(true);
    };
    window.addEventListener("click", unlock, { capture: true });
    return () => window.removeEventListener("click", unlock, { capture: true });
  }, [isEnabled]);

  useEffect(
    () => () => {
      void contextRef.current?.close();
      contextRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const context = contextRef.current;
    // Already over, such as when coming back to an old countdown.
    if (!context || !isUnlocked || !endsAt || endsAt <= Date.now()) return;

    let bookedFor: number | null = null;
    let cancel = () => {};

    function book() {
      if (!context) return;
      const hasPlayed = bookedFor !== null && context.currentTime >= bookedFor;
      if (hasPlayed || !endsAt) return;
      const due =
        context.currentTime + Math.max(0, (endsAt - Date.now()) / 1000);
      if (bookedFor !== null && Math.abs(due - bookedFor) < MAX_DRIFT) return;
      cancel();
      cancel = bookChime(context, due);
      bookedFor = due;
    }

    // The sound clock stops while a phone is locked or a laptop sleeps.
    function catchUp() {
      if (document.visibilityState !== "visible") return;
      void context?.resume().catch(() => {});
      book();
    }

    // Changing from a session to its break pauses the sound clock on the way.
    void context.resume().catch(() => {});
    book();
    const check = setTimeout(book, endsAt - Date.now());
    document.addEventListener("visibilitychange", catchUp);
    return () => {
      clearTimeout(check);
      document.removeEventListener("visibilitychange", catchUp);
      cancel();
      if (context.state === "running") void context.suspend();
    };
  }, [endsAt, isUnlocked]);
}
