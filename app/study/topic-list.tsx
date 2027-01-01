"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { StudyKitCard } from "@/components/StudyKitCard";
import { card } from "@/components/styles";
import { formatMinutes, formatTimeAgo } from "@/lib/duration";
import type { Topic } from "@/lib/review";

function TopicRow({ topic, now }: { topic: Topic; now: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const count = topic.quizzes.length;
  return (
    <li>
      <details onToggle={(event) => setIsOpen(event.currentTarget.open)}>
        <summary className="flex min-h-16 cursor-pointer touch-manipulation list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{topic.name}</span>
            <span className="block text-sm text-muted">
              {count} {count === 1 ? "quiz" : "quizzes"},{" "}
              {formatMinutes(topic.minutes)} studied
            </span>
          </span>
          <ChevronRight
            className={`size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
            aria-hidden="true"
          />
        </summary>
        {/* Only built once opened, as there can be many. */}
        {isOpen && (
          <ul className="flex flex-col gap-6 pt-2 pb-5">
            {topic.quizzes.map((quiz) => (
              <li key={quiz.id} className="flex flex-col gap-3">
                {count > 1 && (
                  <p className="text-sm text-muted">
                    {formatTimeAgo(quiz.createdAt, now)}
                  </p>
                )}
                <StudyKitCard kit={quiz.kit} />
              </li>
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}

/** Every saved quiz, one row for each topic. */
export function TopicList({ topics, now }: { topics: Topic[]; now: number }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Your topics</h2>
      <ul className={`${card} divide-y divide-line py-1!`}>
        {topics.map((topic) => (
          <TopicRow key={topic.name} topic={topic} now={now} />
        ))}
      </ul>
    </section>
  );
}
