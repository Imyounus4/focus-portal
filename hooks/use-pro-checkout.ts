"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CheckoutOrder, CheckoutResponse } from "@/lib/checkout";
import { loadRazorpay } from "@/lib/razorpay-checkout";
import { createClient } from "@/utils/supabase/client";

const POLL_MS = 2_000;
const POLL_LIMIT = 45;
const START_FAILED =
  "Couldn't open checkout. Check your connection and try again.";

/**
 * idle → starting → paying → confirming → done. "delayed" means they paid but
 * the webhook hasn't arrived yet.
 */
export type CheckoutStatus =
  | "idle"
  | "starting"
  | "paying"
  | "confirming"
  | "delayed"
  | "done";

async function createOrder(): Promise<CheckoutOrder | string> {
  const response = await fetch("/api/checkout/razorpay", { method: "POST" });
  const result = (await response.json()) as CheckoutResponse;
  return "error" in result ? result.error : result;
}

export function useProCheckout() {
  const router = useRouter();
  const [status, setStatus] = useState<CheckoutStatus>("idle");
  const [error, setError] = useState<string>();

  async function start() {
    setStatus("starting");
    setError(undefined);
    try {
      const [Razorpay, order, session] = await Promise.all([
        loadRazorpay(),
        createOrder(),
        createClient().auth.getSession(),
      ]);
      const user = session.data.session?.user;
      if (typeof order === "string" || !user) {
        setStatus("idle");
        setError(typeof order === "string" ? order : "Sign in to upgrade.");
        router.refresh();
        return;
      }

      let hasFailed = false;
      const checkout = new Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "Focus Portal",
        description: "Pro launch pass",
        prefill: { email: user.email },
        // The webhook needs this if it only receives the payment.
        notes: { user_id: user.id },
        theme: { color: "#f5c451" },
        handler: () => setStatus("confirming"),
        modal: {
          ondismiss: () => {
            setStatus("idle");
            if (hasFailed) {
              setError("The payment didn't go through. You can try again.");
            }
          },
        },
      });
      // Razorpay shows its own message and retry, so wait until it's closed.
      checkout.on("payment.failed", () => {
        hasFailed = true;
      });
      setStatus("paying");
      checkout.open();
    } catch (startError) {
      console.error("Could not start checkout:", startError);
      setStatus("idle");
      setError(START_FAILED);
    }
  }

  // Only the webhook can grant Pro, so wait for it to show up.
  useEffect(() => {
    if (status !== "confirming") return;
    const supabase = createClient();
    let attempts = 0;
    let isActive = true;

    async function check() {
      attempts += 1;
      const { data: auth } = await supabase.auth.getSession();
      const userId = auth.session?.user.id;
      const { data } = userId
        ? await supabase
            .from("profiles")
            .select("is_pro")
            .eq("id", userId)
            .maybeSingle()
        : { data: null };
      if (!isActive) return;

      if (data?.is_pro) {
        setStatus("done");
        router.refresh();
      } else if (attempts >= POLL_LIMIT) {
        setStatus("delayed");
      } else {
        timeout = setTimeout(check, POLL_MS);
      }
    }

    let timeout = setTimeout(check, 500);
    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [status, router]);

  return { status, error, start };
}
