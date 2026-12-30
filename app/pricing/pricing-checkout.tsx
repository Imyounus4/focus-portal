"use client";

import { CheckoutPanel } from "@/components/checkout-panel";
import { useProCheckout } from "@/hooks/use-pro-checkout";

export function PricingCheckout({ isPro }: { isPro: boolean }) {
  const { status, error, start } = useProCheckout();
  return (
    <CheckoutPanel
      status={isPro ? "done" : status}
      error={error}
      onStart={start}
    />
  );
}
