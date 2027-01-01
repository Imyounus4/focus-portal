import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NamesGate } from "@/components/names/names-gate";
import { card } from "@/components/styles";
import { MainNav } from "@/components/main-nav";
import { defaultCat, loadCats } from "@/lib/cats";
import { loadMemberNames } from "@/lib/member-names";
import { fallbackDisplayName } from "@/lib/profile";
import { loadRecapHistory } from "@/lib/recap-history";
import { createClient } from "@/utils/supabase/server";
import { GoalCard } from "./goal-card";
import { NamesCard } from "./names-card";
import { ProfileCat } from "./profile-cat";

export const metadata: Metadata = { title: "Your Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  const [profile, goal, cats, history, names] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("goals")
      .select("title, target_date, started_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    loadCats(supabase, [user.id]),
    loadRecapHistory(supabase, "user_id", user.id),
    loadMemberNames(user.id),
  ]);
  if (profile.error) {
    console.error("Could not load profile:", profile.error.message);
  }
  if (goal.error) console.error("Could not load goal:", goal.error.message);

  const name = profile.data?.display_name || fallbackDisplayName(user);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <MainNav />
      <Link
        href="/dashboard"
        className="inline-flex min-h-12 items-center gap-2 self-start font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Dashboard
      </Link>

      <ProfileCat
        userId={user.id}
        name={name}
        initialLook={cats[user.id] ?? defaultCat(user.id)}
        recapDates={history?.map((recap) => recap.created_at) ?? []}
      >
        {names === "error" ? (
          <p role="alert" className={`${card} text-danger`}>
            Couldn&apos;t load your names. Refresh to try again.
          </p>
        ) : (
          names && <NamesCard names={names} />
        )}
        {/* An empty form here could overwrite a goal that failed to load. */}
        {goal.error ? (
          <p role="alert" className={`${card} text-danger`}>
            Couldn&apos;t load your goal. Refresh to try again.
          </p>
        ) : (
          <GoalCard goal={goal.data} />
        )}
      </ProfileCat>
      <NamesGate userId={user.id} />
    </main>
  );
}
