import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MainNav } from "@/components/main-nav";
import { NamesGate } from "@/components/names/names-gate";
import { toSavedQuiz } from "@/lib/review";
import { loadWeek } from "@/lib/week";
import { createClient } from "@/utils/supabase/server";
import { ExamCountdown } from "./exam-countdown";
import { StudyHub } from "./study-hub";

export const metadata: Metadata = { title: "Study" };

/** Enough for months, and few enough to ask for all their reviews at once. */
const QUIZ_LIMIT = 100;

export default async function StudyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/study");

  const [goal, recaps, week] = await Promise.all([
    supabase
      .from("goals")
      .select("title, target_date, started_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("recaps")
      .select("id, focus_tag, duration_minutes, created_at, study_kit")
      .eq("user_id", user.id)
      .not("study_kit", "is", null)
      .order("created_at", { ascending: false })
      .limit(QUIZ_LIMIT),
    loadWeek(supabase, user.id),
  ]);
  if (goal.error) console.error("Could not load goal:", goal.error.message);
  if (recaps.error) {
    console.error("Could not load quizzes:", recaps.error.message);
  }

  const quizzes = recaps.data?.flatMap(toSavedQuiz) ?? null;
  const reviews = quizzes?.length
    ? await supabase
        .from("card_reviews")
        .select("recap_id, card_index, box, due_on")
        .eq("user_id", user.id)
        .in(
          "recap_id",
          quizzes.map((quiz) => quiz.id),
        )
    : null;
  if (reviews?.error) {
    console.error("Could not load card reviews:", reviews.error.message);
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <MainNav />
      <h1 className="text-3xl font-bold tracking-tight">Study</h1>
      {!goal.error && <ExamCountdown goal={goal.data} />}
      {quizzes ? (
        <StudyHub
          userId={user.id}
          initialQuizzes={quizzes}
          initialWeek={week}
          initialReviews={reviews ? reviews.data : []}
        />
      ) : (
        <p role="alert" className="text-danger">
          Couldn&apos;t load your quizzes. Refresh to try again.
        </p>
      )}
      <NamesGate userId={user.id} />
    </main>
  );
}
