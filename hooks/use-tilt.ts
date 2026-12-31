"use client";

import { useSyncExternalStore } from "react";

type AskablePermission = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

let isAnswered = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** iPhones and iPads only share tilt after a tap. Most others just do. */
function permission(): AskablePermission | undefined {
  return typeof DeviceOrientationEvent === "undefined"
    ? undefined
    : (DeviceOrientationEvent as unknown as AskablePermission);
}

export function useTiltPermission() {
  const needsAsking = useSyncExternalStore(
    subscribe,
    () =>
      !isAnswered &&
      !!permission()?.requestPermission &&
      window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );

  async function ask() {
    try {
      await permission()?.requestPermission?.();
    } catch {
      // Refused, or not allowed here. The room still follows scrolling.
    }
    isAnswered = true;
    listeners.forEach((listener) => listener());
  }

  return { needsAsking, ask };
}
