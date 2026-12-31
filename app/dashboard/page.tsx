import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProBadge } from "@/components/pro-badge";
import { SubmitButton } from "@/components/submit-button";
import { fallbackDisplayName } from "@/lib/profile";
import { loadRecapHistory } from "@/lib/recap-history";
import { createClient } from "@/utils/supabase/server";
import { signOut } from "./actions";
import { CreateRoomForm } from "./create-room-form";
import { DashboardFooter } from "./dashboard-footer";
import { JoinRoomForm } from "./join-room-form";
import { PersonalStats } from "./personal-stats";
import { RoomList } from "./room-list";

export const metadata: Metadata = { title: "Dashboard" };

const ROOM_LIMIT = 50;

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profile, rooms, history, sessionCount] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, is_pro")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("rooms")
      .select("id, name")
      .order("created_at", { ascending: false })
      .limit(ROOM_LIMIT),
    loadRecapHistory(supabase, "user_id", user.id),
    supabase
      .from("recaps")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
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
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <span className="truncate">{displayName}</span>
            {profile.data?.is_pro && <ProBadge />}
          </h1>
        </div>
        <form action={signOut} className="shrink-0">
          <SubmitButton variant="secondary">Sign Out</SubmitButton>
        </form>
      </header>

      <PersonalStats
        recaps={
          history?.map(({ created_at, duration_minutes }) => ({
            created_at,
            duration_minutes,
          })) ?? null
        }
        totalSessions={sessionCount.count}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <CreateRoomForm />
        <JoinRoomForm />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Your Rooms</h2>
        <RoomList rooms={rooms.data} />
      </section>

      <DashboardFooter />
    </main>
  );
}
