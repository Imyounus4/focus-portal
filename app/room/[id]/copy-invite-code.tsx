"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { secondaryButton } from "@/components/styles";

type CopyStatus = "idle" | "copied" | "failed";

const labels: Record<CopyStatus, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Select the code to copy",
};

export function CopyInviteCode({ code }: { code: string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timeout = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timeout);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const Icon = status === "copied" ? Check : Copy;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div>
        <p className="text-sm text-muted">Invite code</p>
        <p className="font-mono text-2xl font-bold tracking-widest select-all">
          {code}
        </p>
      </div>
      <button type="button" onClick={copy} className={secondaryButton}>
        <Icon className="size-5" aria-hidden="true" />
        <span aria-live="polite">{labels[status]}</span>
      </button>
    </div>
  );
}
