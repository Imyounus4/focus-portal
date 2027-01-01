import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Recap } from "@/types/database";
import { localDay } from "@/utils/stats";

export type WeekLog = Pick<
  Recap,
  "id" | "created_at" | "duration_minutes" | "focus_tag"
>;

export type WeekDay = {
  date: string;
  /** "Mon" */
  short: string;
  /** "Today", "Yesterday" or "Monday" */
  long: string;
  minutes: number;
};

const TOP_TOPICS = 3;
/** A day extra, because the browser's days can start before the server's. */
const LOADED_MS = 8 * 24 * 60 * 60 * 1000;

/** Null if loading fails. */
export async function loadWeek(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<WeekLog[] | null> {
  const { data, error } = await supabase
    .from("recaps")
    .select("id, created_at, duration_minutes, focus_tag")
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - LOADED_MS).toISOString());
  if (error) console.error("Could not load the week:", error.message);
  return data;
}

/** The last seven days, ending today. Days are local, so call it in the browser. */
export function weekDays(logs: WeekLog[], now: number): WeekDay[] {
  const today = new Date(now);
  return Array.from({ length: 7 }, (_, i) => {
    const ago = 6 - i;
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - ago,
    );
    const date = localDay(day);
    return {
      date,
      short: day.toLocaleDateString("en", { weekday: "short" }),
      long:
        ago === 0
          ? "Today"
          : ago === 1
            ? "Yesterday"
            : day.toLocaleDateString("en", { weekday: "long" }),
      minutes: logs
        .filter((log) => localDay(new Date(log.created_at)) === date)
        .reduce((total, log) => total + log.duration_minutes, 0),
    };
  });
}

/** The topics with the most time in those days. Only quizzes have topics. */
export function topTopics(
  logs: WeekLog[],
  days: WeekDay[],
): { name: string; minutes: number }[] {
  const dates = new Set(days.map((day) => day.date));
  const topics = new Map<string, { name: string; minutes: number }>();
  for (const log of logs) {
    const name = log.focus_tag?.trim();
    if (!name || !dates.has(localDay(new Date(log.created_at)))) continue;
    const topic = topics.get(name.toLowerCase()) ?? { name, minutes: 0 };
    topic.minutes += log.duration_minutes;
    topics.set(name.toLowerCase(), topic);
  }
  return [...topics.values()]
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, TOP_TOPICS);
}
