"use client";

import { useEffect } from "react";

/** Turns on opening without internet, and reminders. Not in development. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`)
      .catch((error) => console.error("Could not set up offline use:", error));
  }, []);
  return null;
}
