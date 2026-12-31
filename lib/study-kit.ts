export type Flashcard = { front: string; back: string };

export type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type StudyKit = { flashcards: Flashcard[]; quiz: QuizQuestion[] };

export const FLASHCARDS = { min: 4, max: 6 };
export const QUESTIONS = { min: 3, max: 5 };
export const OPTION_COUNT = 4;

const asRecord = (value: unknown) =>
  (typeof value === "object" && value !== null ? value : {}) as Record<
    string,
    unknown
  >;
const asList = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];
const asText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

function parseFlashcard(value: unknown): Flashcard[] {
  const card = asRecord(value);
  const [front, back] = [asText(card.front), asText(card.back)];
  return front && back ? [{ front, back }] : [];
}

function parseQuestion(value: unknown): QuizQuestion[] {
  const item = asRecord(value);
  const question = asText(item.question);
  const options = asList(item.options).map(asText);
  const { correctIndex } = item;
  if (
    !question ||
    options.length !== OPTION_COUNT ||
    options.some((option) => !option) ||
    typeof correctIndex !== "number" ||
    !Number.isInteger(correctIndex) ||
    correctIndex < 0 ||
    correctIndex >= OPTION_COUNT
  ) {
    return [];
  }
  return [
    { question, options, correctIndex, explanation: asText(item.explanation) },
  ];
}

/**
 * Keeps only complete cards and questions, or returns null if there are none.
 * Used on Gemini's reply, and on saved kits before showing them.
 */
export function parseStudyKit(value: unknown): StudyKit | null {
  const kit = asRecord(value);
  const flashcards = asList(kit.flashcards)
    .flatMap(parseFlashcard)
    .slice(0, FLASHCARDS.max);
  const quiz = asList(kit.quiz).flatMap(parseQuestion).slice(0, QUESTIONS.max);
  return flashcards.length || quiz.length ? { flashcards, quiz } : null;
}
