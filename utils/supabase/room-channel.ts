import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "./client";

type RoomChannelOptions = {
  name: string;
  /** Adds the `postgres_changes` listeners. */
  listen: (channel: RealtimeChannel) => RealtimeChannel;
  /** Fetches current rows: on opening, and whenever changes start flowing. */
  reload: () => void;
  onDisconnectedChange?: (isDisconnected: boolean) => void;
};

/** Opens a Realtime channel and returns a function that closes it. */
export function openRoomChannel({
  name,
  listen,
  reload,
  onDisconnectedChange,
}: RoomChannelOptions): () => void {
  const supabase = createClient();
  let channel: RealtimeChannel | undefined;
  let isActive = true;

  async function open() {
    // Without the user's token, RLS would silently filter out every change.
    await supabase.realtime.setAuth();
    if (!isActive) return;
    reload();

    channel = listen(supabase.channel(name))
      // Changes only start flowing at this point, which is later than
      // SUBSCRIBED. Reload to pick up anything missed before it, including
      // after a reconnect.
      .on("system", {}, (message) => {
        if (!isActive || message.extension !== "postgres_changes") return;
        onDisconnectedChange?.(message.status !== "ok");
        if (message.status === "ok") reload();
      })
      .subscribe((status) => {
        if (isActive && status !== "SUBSCRIBED") onDisconnectedChange?.(true);
      });
  }

  void open();

  return () => {
    isActive = false;
    if (channel) void supabase.removeChannel(channel);
  };
}
