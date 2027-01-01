"use client";

import { useState } from "react";
import { card } from "@/components/styles";
import { formatMinutes } from "@/lib/duration";
import { topTopics, weekDays, type WeekLog } from "@/lib/week";

const describe = (minutes: number) =>
  minutes > 0 ? formatMinutes(minutes) : "Nothing yet";

/** Seven bars, one for each day, and where the time went. */
export function WeekCard({ logs, now }: { logs: WeekLog[]; now: number }) {
  const [picked, setPicked] = useState<string | null>(null);
  const days = weekDays(logs, now);
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  const longest = Math.max(1, ...days.map((day) => day.minutes));
  const topics = topTopics(logs, days);
  // The hovered, focused or tapped day.
  const shown = days.find((day) => day.date === picked);

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div>
        <h2 className="text-lg font-semibold">This week</h2>
        <p role="status" className="text-muted tabular-nums">
          {shown
            ? `${shown.long}: ${describe(shown.minutes)}`
            : total > 0
              ? `${formatMinutes(total)} in the last 7 days`
              : "Nothing yet. Your first session will show here."}
        </p>
      </div>
      <ul
        aria-label="Time studied each day"
        className="grid grid-cols-7"
        onPointerLeave={() => setPicked(null)}
      >
        {days.map((day) => (
          <li key={day.date}>
            {/* The whole column responds, as the bars can be tiny. */}
            <button
              type="button"
              aria-label={`${day.long}: ${describe(day.minutes)}`}
              onPointerEnter={() => setPicked(day.date)}
              onFocus={() => setPicked(day.date)}
              onBlur={() => setPicked(null)}
              onClick={() => setPicked(day.date)}
              className="flex w-full touch-manipulation flex-col items-center gap-2 rounded-xl py-1"
            >
              <span className="flex h-20 w-full items-end justify-center border-b border-line">
                <span
                  className={`w-5 rounded-t bg-accent ${shown && shown.date !== day.date ? "opacity-40" : ""}`}
                  style={{
                    height: day.minutes
                      ? `max(4px, ${(day.minutes / longest) * 100}%)`
                      : 0,
                  }}
                />
              </span>
              <span
                className={`text-xs ${day.long === "Today" ? "font-bold" : "text-muted"}`}
              >
                {day.short}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {topics.length > 0 && (
        <dl aria-label="Top topics" className="flex flex-col gap-1">
          {topics.map((topic) => (
            <div key={topic.name} className="flex justify-between gap-3">
              <dt className="min-w-0 truncate">{topic.name}</dt>
              <dd className="shrink-0 text-muted tabular-nums">
                {formatMinutes(topic.minutes)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
