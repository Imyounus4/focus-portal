import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { fallbackDisplayName } from "@/lib/profile";
import { createClient } from "@/utils/supabase/server";
import { signOut } from "./actions";
import { CreateRoomForm } from "./create-room-form";
import { JoinRoomForm } from "./join-room-form";
import { RoomList } from "./room-list";

export const metadata: Metadata = { title: "Dashboard" };

const ROOM_LIMIT = 50;

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profile, rooms] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("rooms")
      .select("id, name")
      .order("created_at", { ascending: false })
      .limit(ROOM_LIMIT),
  ]);
  if (profile.error) {
    console.error("Could not load profile:", profile.error.message);
  }
  if (rooms.error) console.error("Could not load rooms:", rooms.error.message);

  const displayName = profile.data?.display_name || fallbackDisplayName(user);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-5 pt-6 pb-12">
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">Signed in as</p>
          <h1 className="truncate text-2xl font-bold">{displayName}</h1>
        </div>
        <form action={signOut} className="shrink-0">
          <SubmitButton variant="secondary">Sign Out</SubmitButton>
        </form>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <CreateRoomForm />
        <JoinRoomForm />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Your Rooms</h2>
        <RoomList rooms={rooms.data} />
      </section>
    </main>
  );
}
