import { NextResponse } from "next/server";
import {
  isValidSignature,
  readProPurchase,
  type ProPurchase,
} from "@/lib/razorpay-webhook";
import { createAdminClient } from "@/utils/supabase/admin";

// Razorpay expects an answer within 5 seconds.
const DATABASE_TIMEOUT_MS = 4_000;
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

async function grantPro(eventId: string, purchase: ProPurchase) {
  const supabase = createAdminClient();
  const signal = AbortSignal.timeout(DATABASE_TIMEOUT_MS);

  const seen = await supabase
    .from("payment_events")
    .select("event_id")
    .eq("event_id", eventId)
    .abortSignal(signal)
    .maybeSingle();
  if (seen.error) throw new Error(seen.error.message);
  if (seen.data) return;

  const profile = await supabase
    .from("profiles")
    .upsert({ id: purchase.userId, is_pro: true }, { onConflict: "id" })
    .abortSignal(signal);
  if (profile.error?.code === FOREIGN_KEY_VIOLATION) {
    // The account was deleted, so retrying can't help.
    console.error("Paid, but the account no longer exists:", purchase);
    return;
  }
  if (profile.error) throw new Error(profile.error.message);

  // Recorded last: if this came first and the upgrade failed, the retry would
  // be skipped as a duplicate. Granting Pro twice is harmless.
  const record = await supabase
    .from("payment_events")
    .insert({
      event_id: eventId,
      event_type: purchase.eventType,
      payment_id: purchase.paymentId,
      order_id: purchase.orderId,
      user_id: purchase.userId,
      amount: purchase.amount,
    })
    .abortSignal(signal);
  if (record.error && record.error.code !== UNIQUE_VIOLATION) {
    console.error("Pro granted, but not recorded:", purchase, record.error);
  }
}

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Missing RAZORPAY_WEBHOOK_SECRET.");
    return NextResponse.json({ error: "Not configured." }, { status: 500 });
  }

  // The signature covers the exact bytes sent, so read them before parsing.
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!isValidSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const purchase = readProPurchase(rawBody);
  if (purchase) {
    // Without an event id, the payment id still identifies a repeat delivery.
    const eventId =
      request.headers.get("x-razorpay-event-id") ??
      `${purchase.eventType}:${purchase.paymentId ?? purchase.orderId}`;
    try {
      await grantPro(eventId, purchase);
    } catch (error) {
      console.error("Paid, but could not grant Pro:", purchase, error);
      // Razorpay retries failures for 24 hours. A 200 here would leave someone
      // who has paid without Pro.
      return NextResponse.json({ error: "Try again." }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
