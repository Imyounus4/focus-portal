import { createClient } from "@/utils/supabase/client";
import { GEMINI_KEY_HEADER } from "./gemini-key";
import type { QuizRequest, QuizResponse } from "./recap";

const FAILED = "Couldn't save your recap. Check your connection and try again.";

/** Returns an error message or code, or null once the quiz is saved. */
export async function saveWithQuiz(
  body: QuizRequest,
  geminiKey: string | null,
): Promise<string | null> {
  try {
    const response = await fetch("/api/quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(geminiKey && { [GEMINI_KEY_HEADER]: geminiKey }),
      },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    const result = (await response.json()) as QuizResponse;
    return "error" in result ? result.error : FAILED;
  } catch {
    return FAILED;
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
