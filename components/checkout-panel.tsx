"use client";

import { CircleCheck, LoaderCircle, Sparkles } from "lucide-react";
import type { CheckoutStatus } from "@/hooks/use-pro-checkout";
import { PRO_PRICE_LABEL } from "@/lib/plans";
import { FormMessage } from "./form-message";
import { primaryButton } from "./styles";

type CheckoutPanelProps = {
  status: CheckoutStatus;
  error?: string;
  onStart: () => void;
};

/** The upgrade button, replaced by progress once someone has paid. */
export function CheckoutPanel({ status, error, onStart }: CheckoutPanelProps) {
  if (status === "confirming" || status === "delayed") {
    const isWaiting = status === "confirming";
    return (
      <div role="status" className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-lg font-semibold">
          {isWaiting && (
            <LoaderCircle
              className="size-5 animate-spin text-accent"
              aria-hidden="true"
            />
          )}
          You&apos;re upgrading to Pro!
        </p>
        <p className="text-muted">
          {isWaiting
            ? "Payment received. We're unlocking Pro now, which usually takes a few seconds."
            : "Payment received, but it's taking longer than usual to confirm. Please don't pay again. Check back in a few minutes and Pro should be on."}
        </p>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div role="status" className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CircleCheck className="size-6 text-focus" aria-hidden="true" />
          You&apos;re Pro!
        </p>
        <p className="text-muted">
          Unlimited rooms and AI recaps are on. Thank you for the support.
        </p>
      </div>
    );
  }

  const isBusy = status !== "idle";
  return (
    <div className="flex flex-col gap-3">
      <FormMessage error={error} />
      <button
        type="button"
        onClick={onStart}
        disabled={isBusy}
        aria-busy={isBusy}
        className={primaryButton}
      >
        {isBusy ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="size-5" aria-hidden="true" />
        )}
        {isBusy ? "Opening checkout…" : `Get Pro for ${PRO_PRICE_LABEL}`}
      </button>
      <p className="text-center text-sm text-muted">
        One-time payment. Not a subscription.
      </p>
    </div>
  );
}
