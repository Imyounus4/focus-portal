import { createClient } from "@/utils/supabase/client";
import { announceCardsChanged } from "./cards-changed";
import { GEMINI_KEY_HEADER } from "./gemini-key";
import type { QuizRequest, QuizResponse } from "./recap";
import { parseStudyKit, type StudyKit } from "./study-kit";

const OFFLINE =
  "Couldn't reach the server. Your time is kept. Check your connection and try again.";
const SIGNED_OUT =
  "Your sign-in has expired. Your time is kept. Sign in again, then save.";

/** Includes a code, so a problem can be traced from a screenshot. */
const failed = (code: string | number) =>
  `Couldn't save your session. Your time is kept. (Code ${code})`;

type QuizResult =
  /** A message or code. */
  | { error: string }
  /** The kit is only for signed-out people, whose quiz isn't saved. */
  | { error: null; guestKit: StudyKit | null };

export async function saveWithQuiz(
  body: QuizRequest,
  geminiKey: string | null,
): Promise<QuizResult> {
  let response: Response;
  try {
    response = await fetch("/api/quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(geminiKey && { [GEMINI_KEY_HEADER]: geminiKey }),
      },
      body: JSON.stringify(body),
    });
  } catch {
    return { error: OFFLINE };
  }

  // A crash or timeout on the server sends back a page instead of JSON.
  const result = (await response
    .json()
    .catch(() => null)) as QuizResponse | null;
  if (result && "error" in result) return { error: result.error };
  if (!response.ok || !result) return { error: failed(response.status) };
  if (!("isGuest" in result)) {
    announceCardsChanged();
    return { error: null, guestKit: null };
  }
  const guestKit = parseStudyKit(result.study_kit);
  return guestKit ? { error: null, guestKit } : { error: failed("quiz") };
}

/** Keeps the session and its note when the AI can't help. */
export async function saveWithoutQuiz({
  roomId,
  durationMinutes,
  rawNote,
}: QuizRequest): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return SIGNED_OUT;
  const { error, status } = await supabase.from("recaps").insert({
    room_id: roomId,
    user_id: data.session.user.id,
    duration_minutes: durationMinutes,
    raw_note: rawNote,
  });
  if (!error) return null;
  console.error("Could not save recap:", error.message);
  // Supabase reports a request that never arrived as status 0.
  if (status === 0) return OFFLINE;
  if (status === 401) return SIGNED_OUT;
  return failed(error.code || status);
}
