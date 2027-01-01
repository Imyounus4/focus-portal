import { createClient } from "@supabase/supabase-js";
import { sendNotification, WebPushError } from "web-push";
import type { Database, PushSubscriptionRow } from "@/types/database";
import { getSupabaseEnv } from "@/utils/supabase/env";

export const maxDuration = 60;

const PAGE_SIZE = 1000;
const AT_ONCE = 20;
const SECONDS_TO_DELIVER = 6 * 60 * 60;

/** The addresses come from browsers, so only real push services are contacted. */
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|[\w-]+\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/;

function isPushService(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

/** Run once a day by Vercel (see vercel.json), which sends CRON_SECRET. */
export async function GET(request: Request) {
  const {
    CRON_SECRET,
    SUPABASE_SERVICE_ROLE_KEY,
    VAPID_PRIVATE_KEY,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    VERCEL_PROJECT_PRODUCTION_URL,
  } = process.env;
  if (
    !CRON_SECRET ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !VAPID_PRIVATE_KEY ||
    !NEXT_PUBLIC_VAPID_PUBLIC_KEY
  ) {
    return Response.json({ error: "Reminders aren't set up" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }

  const supabase = createClient<Database>(
    getSupabaseEnv().url,
    SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  const vapidDetails = {
    subject: `https://${VERCEL_PROJECT_PRODUCTION_URL ?? "localhost"}`,
    publicKey: NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey: VAPID_PRIVATE_KEY,
  };
  const today = new Date().toISOString().slice(0, 10);

  const devices: PushSubscriptionRow[] = [];
  while (true) {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("*")
      .order("endpoint")
      .range(devices.length, devices.length + PAGE_SIZE - 1);
    if (error) {
      console.error("Could not load devices:", error.message);
      return Response.json(
        { error: "Could not load devices" },
        { status: 500 },
      );
    }
    devices.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  /** Returns whether a reminder was sent. */
  async function remind(device: PushSubscriptionRow): Promise<boolean> {
    if (!isPushService(device.endpoint)) return false;
    const { data: count, error } = await supabase.rpc("cards_due", {
      today,
      person: device.user_id,
    });
    if (error) console.error("Could not count cards:", error.message);
    if (!count) return false;
    try {
      await sendNotification(
        {
          endpoint: device.endpoint,
          keys: { p256dh: device.p256dh, auth: device.auth },
        },
        JSON.stringify({
          title: count === 1 ? "1 card is ready" : `${count} cards are ready`,
          body: "A few minutes now will help you remember them.",
        }),
        { vapidDetails, TTL: SECONDS_TO_DELIVER },
      );
      return true;
    } catch (failure) {
      const status =
        failure instanceof WebPushError ? failure.statusCode : undefined;
      // The app was deleted, or notifications were turned off.
      if (status === 404 || status === 410) {
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", device.endpoint);
      } else {
        console.error("Could not send a reminder:", status ?? failure);
      }
      return false;
    }
  }

  let sent = 0;
  for (let i = 0; i < devices.length; i += AT_ONCE) {
    const results = await Promise.all(
      devices.slice(i, i + AT_ONCE).map(remind),
    );
    sent += results.filter(Boolean).length;
  }
  return Response.json({ devices: devices.length, sent });
}
