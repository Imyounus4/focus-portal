import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NamesGate } from "@/components/names/names-gate";
import { SettingsButton } from "@/components/settings-button";
import { SubmitButton } from "@/components/submit-button";
import { fallbackDisplayName } from "@/lib/profile";
import { defaultCat, loadCats } from "@/lib/cats";
import { loadRecapHistory } from "@/lib/recap-history";
import { createClient } from "@/utils/supabase/server";
import { signOut } from "./actions";
import { CreateRoomForm } from "./create-room-form";
import { HomeCat } from "./home-cat";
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

  const [profile, rooms, history, sessionCount, cats] = await Promise.all([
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
    loadRecapHistory(supabase, "user_id", user.id),
    supabase
      .from("recaps")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    loadCats(supabase, [user.id]),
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
          <h1 className="truncate text-2xl font-bold">{displayName}</h1>
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-muted hover:text-foreground"
          >
            Your profile
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="flex shrink-0 gap-2">
          <SettingsButton />
          <form action={signOut}>
            <SubmitButton variant="secondary">Sign Out</SubmitButton>
          </form>
        </div>
      </header>

      <HomeCat
        userId={user.id}
        initialLook={cats[user.id] ?? defaultCat(user.id)}
        recapDates={history?.map((recap) => recap.created_at) ?? []}
      >
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Your Rooms</h2>
          <RoomList rooms={rooms.data} />
        </section>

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
      </HomeCat>
      <NamesGate userId={user.id} />
    </main>
  );
}
