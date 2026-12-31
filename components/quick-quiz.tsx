"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import type { QuizQuestion } from "@/lib/study-kit";
import { primaryButton, secondaryButton } from "./styles";

function optionStyle(isPicked: boolean, isCorrect: boolean, isDone: boolean) {
  if (isDone && isCorrect) return "border-focus bg-focus/20";
  if (isDone && isPicked) return "border-danger bg-danger/20";
  return `border-line bg-line/30 ${isDone ? "opacity-60" : "hover:bg-line"}`;
}

/** One question at a time, marked as soon as an option is tapped. */
export function QuickQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);

  const score = picks.filter(
    (pick, i) => pick === questions[i].correctIndex,
  ).length;

  if (index === questions.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <p role="status" className="text-4xl font-extrabold tabular-nums">
          {score}/{questions.length}
        </p>
        <p className="text-muted">
          {score === questions.length
            ? "Every one right. Well done!"
            : "Try the flashcards, then have another go."}
        </p>
        <button
          type="button"
          onClick={() => {
            setIndex(0);
            setPicks([]);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="size-5" aria-hidden="true" />
          Try Again
        </button>
      </div>
    );
  }

  const { question, options, correctIndex, explanation } = questions[index];
  const picked = picks[index];
  const isDone = picked !== undefined;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between gap-3 text-sm font-semibold text-muted tabular-nums">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>
          Score {score}/{questions.length}
        </span>
      </div>
      <p className="font-bold wrap-anywhere">{question}</p>
      <div className="flex flex-col gap-2">
        {options.map((option, i) => {
          const isCorrect = i === correctIndex;
          const isPicked = i === picked;
          return (
            <button
              key={i}
              type="button"
              disabled={isDone}
              onClick={() => setPicks([...picks, i])}
              className={`flex min-h-12 touch-manipulation items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left font-medium wrap-anywhere ${optionStyle(isPicked, isCorrect, isDone)}`}
            >
              {option}
              {isDone && isCorrect && (
                <Check
                  className="size-5 shrink-0 text-focus"
                  aria-label="Right answer"
                />
              )}
              {isDone && isPicked && !isCorrect && (
                <X
                  className="size-5 shrink-0 text-danger"
                  aria-label="Your answer"
                />
              )}
            </button>
          );
        })}
      </div>
      {isDone && (
        <>
          <p role="status" className="text-sm wrap-anywhere">
            <strong
              className={picked === correctIndex ? "text-focus" : "text-danger"}
            >
              {picked === correctIndex ? "Right!" : "Not quite."}
            </strong>{" "}
            {explanation}
          </p>
          <button
            type="button"
            onClick={() => setIndex(index + 1)}
            className={primaryButton}
          >
            {index === questions.length - 1 ? "See My Score" : "Next Question"}
          </button>
        </>
      )}
    </div>
  );
}
