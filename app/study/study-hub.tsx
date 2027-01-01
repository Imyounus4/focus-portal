"use client";

import { useState } from "react";
import Link from "next/link";
import { card, primaryButton } from "@/components/styles";
import { useNow } from "@/hooks/use-now";
import { localDate } from "@/lib/goal";
import {
  dueCards,
  groupByTopic,
  nextReview,
  type ReviewCard,
  type ReviewState,
  type SavedQuiz,
} from "@/lib/review";
import { announceCardsChanged } from "@/lib/cards-changed";
import type { WeekLog } from "@/lib/week";
import { createClient } from "@/utils/supabase/client";
import { ReviewDeck } from "./review-deck";
import { StudyLogs } from "./study-logs";
import { TopicList } from "./topic-list";
import { WeekCard } from "./week-card";

const ONE_MINUTE = 60_000;

type StudyHubProps = {
  userId: string;
  initialQuizzes: SavedQuiz[];
  /** Null if it couldn't be loaded. */
  initialWeek: WeekLog[] | null;
  /** Null if they couldn't be loaded. Quizzes still work. */
  initialReviews: ReviewState[] | null;
};

/** Today's flashcards, the week, every quiz by topic, then the study logs. */
export function StudyHub({
  userId,
  initialQuizzes,
  initialWeek,
  initialReviews,
}: StudyHubProps) {
  // Days follow the browser's clock.
  const now = useNow(ONE_MINUTE);
  const [quizzes, setQuizzes] = useState(initialQuizzes);
  const [week, setWeek] = useState(initialWeek);
  const [reviews, setReviews] = useState(initialReviews);

  function removeLog(id: string) {
    setQuizzes(quizzes.filter((quiz) => quiz.id !== id));
    setWeek(week?.filter((log) => log.id !== id) ?? null);
  }

  /** Returns whether it was saved. */
  async function saveReview(reviewed: ReviewCard, isRemembered: boolean) {
    const next = nextReview(reviewed, isRemembered, localDate(Date.now()));
    const { error } = await createClient()
      .from("card_reviews")
      .upsert({ user_id: userId, ...next });
    if (error) {
      console.error("Could not save review:", error.message);
      return false;
    }
    setReviews((current) => [
      ...(current ?? []).filter(
        (review) =>
          review.recap_id !== next.recap_id ||
          review.card_index !== next.card_index,
      ),
      next,
    ]);
    announceCardsChanged();
    return true;
  }

  return (
    <>
      {quizzes.length === 0 ? (
        <section className={`${card} flex flex-col items-start gap-4`}>
          <div>
            <h2 className="text-lg font-semibold">No quizzes yet</h2>
            <p className="text-muted">
              Finish a session, add a note or a photo, and tap Generate Quiz.
              Your flashcards will come back here to review.
            </p>
          </div>
          <Link href="/" className={primaryButton}>
            Start a Session
          </Link>
        </section>
      ) : reviews ? (
        <ReviewDeck
          due={now ? dueCards(quizzes, reviews, localDate(now)) : null}
          onReview={saveReview}
        />
      ) : (
        <p role="alert" className="text-danger">
          Couldn&apos;t load your review cards. Your quizzes are below.
        </p>
      )}
      {week && now > 0 && <WeekCard logs={week} now={now} />}
      {quizzes.length > 0 && (
        <TopicList topics={groupByTopic(quizzes)} now={now} />
      )}
      <StudyLogs userId={userId} onDeleted={removeLog} />
    </>
  );
}
