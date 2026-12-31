import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { card } from "@/components/styles";
import { defaultCat, loadCats } from "@/lib/cats";
import { fallbackDisplayName } from "@/lib/profile";
import { loadRecapHistory } from "@/lib/recap-history";
import { createClient } from "@/utils/supabase/server";
import { GoalCard } from "./goal-card";
import { NameForm } from "./name-form";
import { ProfileCat } from "./profile-cat";

export const metadata: Metadata = { title: "Your Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  const [profile, goal, cats, history] = await Promise.all([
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
  ]);
  if (profile.error) {
    console.error("Could not load profile:", profile.error.message);
  }
  if (goal.error) console.error("Could not load goal:", goal.error.message);

  const name = profile.data?.display_name || fallbackDisplayName(user);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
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
        <NameForm name={name} />
        {/* An empty form here could overwrite a goal that failed to load. */}
        {goal.error ? (
          <p role="alert" className={`${card} text-danger`}>
            Couldn&apos;t load your goal. Refresh to try again.
          </p>
        ) : (
          <GoalCard goal={goal.data} />
        )}
      </ProfileCat>
    </main>
  );
}
