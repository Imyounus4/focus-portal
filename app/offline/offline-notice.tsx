"use client";

import { useSyncExternalStore } from "react";
import { secondaryButton } from "@/components/styles";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** Never reloads by itself, as that would interrupt a session. */
export function OfflineNotice() {
  const isOnline = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => false,
  );
  return (
    <div className="flex flex-col items-center gap-3 text-center text-muted">
      <p role="status">
        {isOnline
          ? "Your internet looks back. Open the full app to finish and save."
          : "You're offline. The timer still works, and your time is kept until you can save it."}
      </p>
      {isOnline && (
        // A full page load, to leave the saved copy.
        // eslint-disable-next-line @next/next/no-html-link-for-pages
        <a href="/" className={secondaryButton}>
          Open the Full App
        </a>
      )}
    </div>
  );
}
