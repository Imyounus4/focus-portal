import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NamesGate } from "@/components/names/names-gate";
import { CatFigure } from "@/components/cat/cat-body";
import { MainNav } from "@/components/main-nav";
import { fallbackDisplayName } from "@/lib/profile";
import { defaultCat, loadCats } from "@/lib/cats";
import { loadRecapHistory } from "@/lib/recap-history";
import { createClient } from "@/utils/supabase/server";
import { AddRoom } from "./add-room";
import { PersonalStats } from "./personal-stats";
import { RoomList } from "./room-list";
import { SignOutForm } from "./sign-out-form";
import { TodayCard } from "./today-card";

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
      <MainNav />
      <header className="flex items-center gap-3">
        <CatFigure
          look={cats[user.id] ?? defaultCat(user.id)}
          mood="awake"
          className="h-16 shrink-0"
        />
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-2xl font-bold">{displayName}</h1>
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-muted hover:text-foreground"
          >
            Your profile
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <SignOutForm />
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Your Rooms</h2>
        <RoomList rooms={rooms.data} />
        <AddRoom isOpenAtFirst={rooms.data?.length === 0} />
      </section>

      <TodayCard userId={user.id}>
        <PersonalStats
          recaps={
            history?.map(({ created_at, duration_minutes }) => ({
              created_at,
              duration_minutes,
            })) ?? null
          }
          totalSessions={sessionCount.count}
        />
      </TodayCard>
      <NamesGate userId={user.id} />
    </main>
  );
}
