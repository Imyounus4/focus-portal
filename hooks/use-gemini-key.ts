"use client";

import { useSyncExternalStore } from "react";

/** Only ever in this browser: never in Supabase or our logs. */
const STORAGE_KEY = "user_gemini_api_key";
const listeners = new Set<() => void>();

function readKey(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Pass null to clear it. Returns false if this browser won't store it. */
function writeKey(key: string | null): boolean {
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key);
    else localStorage.removeItem(STORAGE_KEY);
    listeners.forEach((listener) => listener());
    return true;
  } catch {
    return false;
  }
}

/** The person's own Gemini key, or null. */
export function useGeminiKey() {
  const key = useSyncExternalStore(subscribe, readKey, () => null);
  return { key, saveKey: writeKey };
}
