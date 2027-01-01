"use client";

import { Share, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  rememberInstallHintDismissed,
  shouldShowInstallHint,
} from "@/lib/install-hint";

const subscribe = () => () => {};

export function InstallHint() {
  const [isDismissed, setIsDismissed] = useState(false);
  // Always hidden in the server render, which can't know the device.
  const canShow = useSyncExternalStore(
    subscribe,
    shouldShowInstallHint,
    () => false,
  );
  if (!canShow || isDismissed) return null;

  function dismiss() {
    rememberInstallHintDismissed();
    setIsDismissed(true);
  }

  return (
    <aside
      aria-label="Install on Home Screen"
      // Out of the way in the solo timer's focus view.
      className="border-b border-line bg-surface [body:has([data-focus-view])_&]:hidden"
    >
      <div className="mx-auto flex max-w-4xl items-center gap-3 py-2 pr-2 pl-5">
        <Share className="size-5 shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">Install on Home Screen</p>
          <p className="text-muted">
            Tap Share → Add to Home Screen for full-screen focus mode.
          </p>
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={dismiss}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl text-muted hover:text-foreground"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
