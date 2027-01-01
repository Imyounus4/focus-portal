import type { CardReview } from "@/types/database";
import { parseStudyKit, type Flashcard, type StudyKit } from "./study-kit";

/** A saved quiz and its flashcards. */
export type SavedQuiz = {
  id: string;
  topic: string;
  minutes: number;
  createdAt: string;
  kit: StudyKit;
};

export type ReviewState = Pick<
  CardReview,
  "recap_id" | "card_index" | "box" | "due_on"
>;

export type ReviewCard = Flashcard & {
  recapId: string;
  cardIndex: number;
  topic: string;
  /** Null until it is first reviewed. */
  review: ReviewState | null;
};

export type Topic = { name: string; minutes: number; quizzes: SavedQuiz[] };

/** Days until a card comes back, which grow each time it is remembered. */
const GAPS = [1, 3, 7, 16, 35];
export const BATCH_SIZE = 5;

const ONE_DAY = 24 * 60 * 60 * 1000;

/** Both dates are YYYY-MM-DD. They parse as UTC, so clock changes don't matter. */
function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * ONE_DAY).toISOString().slice(0, 10);
}

/** Skips anything damaged. */
export function toSavedQuiz(recap: {
  id: string;
  focus_tag: string | null;
  duration_minutes: number;
  created_at: string;
  study_kit: unknown;
}): SavedQuiz[] {
  const kit = parseStudyKit(recap.study_kit);
  if (!kit) return [];
  return [
    {
      id: recap.id,
      topic: recap.focus_tag?.trim() || "Other",
      minutes: recap.duration_minutes,
      createdAt: recap.created_at,
      kit,
    },
  ];
}

/** Cards to review today: the longest overdue first, then new ones. */
export function dueCards(
  quizzes: SavedQuiz[],
  reviews: ReviewState[],
  today: string,
): ReviewCard[] {
  const key = (recapId: string, index: number) => `${recapId}:${index}`;
  const byCard = new Map(
    reviews.map((review) => [key(review.recap_id, review.card_index), review]),
  );
  const cards = quizzes.flatMap(({ id, topic, kit }) =>
    kit.flashcards.map((card, index) => ({
      ...card,
      recapId: id,
      cardIndex: index,
      topic,
      review: byCard.get(key(id, index)) ?? null,
    })),
  );
  const seen = cards
    .filter(({ review }) => review && review.due_on <= today)
    .sort((a, b) =>
      (a.review?.due_on ?? "").localeCompare(b.review?.due_on ?? ""),
    );
  return [...seen, ...cards.filter(({ review }) => !review)];
}

/** A forgotten card starts again tomorrow. A remembered one waits longer. */
export function nextReview(
  card: ReviewCard,
  isRemembered: boolean,
  today: string,
): ReviewState {
  const box = isRemembered
    ? Math.min((card.review?.box ?? 0) + 1, GAPS.length - 1)
    : 0;
  return {
    recap_id: card.recapId,
    card_index: card.cardIndex,
    box,
    due_on: addDays(today, GAPS[box]),
  };
}

/** Groups quizzes by topic, ignoring capitals. The latest topic comes first. */
export function groupByTopic(quizzes: SavedQuiz[]): Topic[] {
  const topics = new Map<string, Topic>();
  for (const quiz of quizzes) {
    const key = quiz.topic.toLowerCase();
    const topic = topics.get(key) ?? {
      name: quiz.topic,
      minutes: 0,
      quizzes: [],
    };
    topic.minutes += quiz.minutes;
    topic.quizzes.push(quiz);
    topics.set(key, topic);
  }
  return [...topics.values()];
}
