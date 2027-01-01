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
import { createClient } from "@/utils/supabase/client";
import { ReviewDeck } from "./review-deck";
import { TopicList } from "./topic-list";

const ONE_MINUTE = 60_000;

type StudyHubProps = {
  userId: string;
  quizzes: SavedQuiz[];
  /** Null if they couldn't be loaded. Quizzes still work. */
  initialReviews: ReviewState[] | null;
};

/** Today's flashcards, then every quiz by topic. */
export function StudyHub({ userId, quizzes, initialReviews }: StudyHubProps) {
  // Days follow the browser's clock.
  const now = useNow(ONE_MINUTE);
  const [reviews, setReviews] = useState(initialReviews);

  if (quizzes.length === 0) {
    return (
      <section className={`${card} flex flex-col items-start gap-4`}>
        <div>
          <h2 className="text-lg font-semibold">No quizzes yet</h2>
          <p className="text-muted">
            Finish a session, add a note or a photo, and tap Generate Quiz. Your
            flashcards will come back here to review.
          </p>
        </div>
        <Link href="/" className={primaryButton}>
          Start a Session
        </Link>
      </section>
    );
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
    return true;
  }

  return (
    <>
      {reviews ? (
        <ReviewDeck
          due={now ? dueCards(quizzes, reviews, localDate(now)) : null}
          onReview={saveReview}
        />
      ) : (
        <p role="alert" className="text-danger">
          Couldn&apos;t load your review cards. Your quizzes are below.
        </p>
      )}
      <TopicList topics={groupByTopic(quizzes)} now={now} />
    </>
  );
}
