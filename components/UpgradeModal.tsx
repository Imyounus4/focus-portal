"use client";

import { useEffect, useRef } from "react";
import { useProCheckout } from "@/hooks/use-pro-checkout";
import { CheckoutPanel } from "./checkout-panel";
import { secondaryButton } from "./styles";

type UpgradeModalProps = {
  isOpen: boolean;
  title: string;
  body: string;
  onClose: () => void;
};

export function UpgradeModal({
  isOpen,
  title,
  body,
  onClose,
}: UpgradeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { status, error, start } = useProCheckout();

  // An open <dialog> covers everything and blocks taps outside it, including on
  // Razorpay's window, so step aside while that is showing.
  const isVisible = isOpen && status !== "paying";
  useEffect(() => {
    if (isVisible) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isVisible]);

  const isBeforePayment = status === "idle" || status === "starting";

  return (
    <dialog
      ref={dialogRef}
      aria-label="Upgrade to Pro"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border border-line bg-surface p-5 text-foreground backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-4">
        {isBeforePayment && (
          <>
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="text-muted">{body}</p>
            <p>Pro gives you unlimited rooms and unlimited AI recaps.</p>
          </>
        )}
        <CheckoutPanel status={status} error={error} onStart={start} />
        <button type="button" onClick={onClose} className={secondaryButton}>
          {isBeforePayment ? "Not Now" : "Close"}
        </button>
      </div>
    </dialog>
  );
}
