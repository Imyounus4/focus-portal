import "server-only";

import { randomUUID } from "node:crypto";
import type { CheckoutOrder } from "./checkout";
import { PRO_CURRENCY, PRO_PRICE_PAISE } from "./plans";

const ORDERS_URL = "https://api.razorpay.com/v1/orders";
const TIMEOUT_MS = 10_000;

/** Creates an order for Pro. Throws if Razorpay isn't set up or rejects it. */
export async function createProOrder(userId: string): Promise<CheckoutOrder> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId || !keySecret || !publicKeyId) {
    throw new Error("Razorpay environment variables are missing.");
  }
  // Checkout rejects an order made with another key, such as test versus live.
  if (publicKeyId !== keyId) {
    throw new Error("NEXT_PUBLIC_RAZORPAY_KEY_ID must match RAZORPAY_KEY_ID.");
  }

  const credentials = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch(ORDERS_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: PRO_PRICE_PAISE,
      currency: PRO_CURRENCY,
      receipt: randomUUID(), // Razorpay allows up to 40 characters.
      notes: { user_id: userId },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Razorpay ${response.status}: ${await response.text()}`);
  }

  const order = (await response.json()) as { id?: unknown };
  if (typeof order.id !== "string") {
    throw new Error("Razorpay returned an order without an id.");
  }
  return {
    orderId: order.id,
    amount: PRO_PRICE_PAISE,
    currency: PRO_CURRENCY,
    keyId: publicKeyId,
  };
}
