import { createClient } from "@/utils/supabase/client";

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

/**
 * "hidden" is for when reminders can't be offered at all. iPhones and iPads
 * only allow them once the app is on the Home Screen.
 */
export type ReminderStatus =
  "hidden" | "needs-install" | "blocked" | "off" | "on";

const canPush = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export async function reminderStatus(
  isInstallable: boolean,
): Promise<ReminderStatus> {
  if (!VAPID_PUBLIC_KEY) return "hidden";
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return "hidden";
  if (!canPush()) return isInstallable ? "needs-install" : "hidden";
  if (Notification.permission === "denied") return "blocked";
  const worker = await navigator.serviceWorker.getRegistration();
  const device = await worker?.pushManager.getSubscription();
  if (!device) return "off";
  // It may belong to someone else who used this device.
  const { data: saved } = await supabase
    .from("push_subscriptions")
    .select("endpoint")
    .eq("endpoint", device.endpoint)
    .maybeSingle();
  return saved ? "on" : "off";
}

/** Call from a tap. Throws if it couldn't be saved. */
export async function turnOnReminders(): Promise<ReminderStatus> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    return permission === "denied" ? "blocked" : "off";
  const worker = await navigator.serviceWorker.ready;
  const device = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: VAPID_PUBLIC_KEY,
  });
  const { keys } = device.toJSON();
  const { error } = await createClient().rpc("save_push_subscription", {
    device_endpoint: device.endpoint,
    device_p256dh: keys?.p256dh ?? "",
    device_auth: keys?.auth ?? "",
  });
  if (error) throw new Error(error.message);
  return "on";
}

export async function turnOffReminders(): Promise<ReminderStatus> {
  if (!canPush()) return "off";
  const worker = await navigator.serviceWorker.getRegistration();
  const device = await worker?.pushManager.getSubscription();
  if (device) {
    const { error } = await createClient()
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", device.endpoint);
    if (error) throw new Error(error.message);
    await device.unsubscribe();
  }
  return "off";
}
