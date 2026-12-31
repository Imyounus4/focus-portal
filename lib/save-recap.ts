import { createClient } from "@/utils/supabase/client";
import { GEMINI_KEY_HEADER } from "./gemini-key";
import type { QuizRequest, QuizResponse } from "./recap";
import { parseStudyKit, type StudyKit } from "./study-kit";

const FAILED = "Couldn't save your recap. Check your connection and try again.";

type QuizResult =
  /** A message or code. */
  | { error: string }
  /** The kit is only for signed-out people, whose quiz isn't saved. */
  | { error: null; guestKit: StudyKit | null };

export async function saveWithQuiz(
  body: QuizRequest,
  geminiKey: string | null,
): Promise<QuizResult> {
  try {
    const response = await fetch("/api/quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(geminiKey && { [GEMINI_KEY_HEADER]: geminiKey }),
      },
      body: JSON.stringify(body),
    });
    const result = (await response.json()) as QuizResponse;
    if (!response.ok) {
      return { error: "error" in result ? result.error : FAILED };
    }
    if (!("isGuest" in result)) return { error: null, guestKit: null };
    const guestKit = parseStudyKit(result.study_kit);
    return guestKit ? { error: null, guestKit } : { error: FAILED };
  } catch {
    return { error: FAILED };
  }
}

/** Keeps the session and its note when the AI can't help. */
export async function saveWithoutQuiz({
  roomId,
  durationMinutes,
  rawNote,
}: QuizRequest): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return "Sign in to save a recap.";
  const { error } = await supabase.from("recaps").insert({
    room_id: roomId,
    user_id: data.session.user.id,
    duration_minutes: durationMinutes,
    raw_note: rawNote,
  });
  if (!error) return null;
  console.error("Could not save recap:", error.message);
  return FAILED;
}
