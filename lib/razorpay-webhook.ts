import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { PRO_CURRENCY, PRO_PRICE_PAISE } from "./plans";
import { isUuid } from "./uuid";

export function isValidSignature(
  rawBody: string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature) return false;
  const expected = Buffer.from(
    createHmac("sha256", secret).update(rawBody).digest("hex"),
  );
  const received = Buffer.from(signature);
  // timingSafeEqual throws if the lengths differ.
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

export type ProPurchase = {
  eventType: string;
  userId: string;
  paymentId: string | null;
  orderId: string | null;
  amount: number;
};

type Entity = Partial<{
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: string;
  // Razorpay sends an empty array when there are no notes.
  notes: { user_id?: unknown } | unknown[];
}>;

type WebhookEvent = {
  event?: string;
  payload?: { payment?: { entity?: Entity }; order?: { entity?: Entity } };
};

function noteUserId(entity: Entity | undefined): string | null {
  const notes = entity?.notes;
  if (!notes || Array.isArray(notes)) return null;
  return isUuid(notes.user_id) ? notes.user_id : null;
}

/** Returns the purchase in a verified event, or null if it isn't one for Pro. */
export function readProPurchase(rawBody: string): ProPurchase | null {
  const { event, payload } = JSON.parse(rawBody) as WebhookEvent;
  if (event !== "payment.captured" && event !== "order.paid") return null;

  const payment = payload?.payment?.entity;
  const order = payload?.order?.entity;
  const paid = event === "order.paid" ? order : payment;
  // Order notes were written by our server, so they come first.
  const userId = noteUserId(order) ?? noteUserId(payment);

  // The key id is public, so anyone can make a ₹1 payment with their own notes.
  // Only the full price in the right currency counts.
  if (
    !userId ||
    paid?.amount !== PRO_PRICE_PAISE ||
    paid.currency !== PRO_CURRENCY
  ) {
    return null;
  }

  return {
    eventType: event,
    userId,
    paymentId: payment?.id ?? null,
    orderId: order?.id ?? payment?.order_id ?? null,
    amount: paid.amount,
  };
}
