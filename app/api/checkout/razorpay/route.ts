import { NextResponse } from "next/server";
import type { CheckoutResponse } from "@/lib/checkout";
import { createProOrder } from "@/lib/razorpay-order";
import { createClient } from "@/utils/supabase/server";

function fail(status: number, error: string) {
  return NextResponse.json<CheckoutResponse>({ error }, { status });
}

/** Takes no input: the price and the buyer are both decided here. */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "Sign in to upgrade.");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("is_pro")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    console.error("Could not check plan:", error.message);
    return fail(500, "Couldn't start checkout. Please try again.");
  }
  // Never charge someone twice for the same thing.
  if (profile?.is_pro) return fail(409, "You already have Pro.");

  try {
    return NextResponse.json<CheckoutResponse>(await createProOrder(user.id));
  } catch (orderError) {
    console.error("Could not create Razorpay order:", orderError);
    return fail(502, "Couldn't start checkout. Please try again.");
  }
}
