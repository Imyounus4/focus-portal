import { NextResponse } from "next/server";
import { GEMINI_KEY_HEADER, looksLikeGeminiKey } from "@/lib/gemini-key";
import {
  generateQuiz,
  ownKeyProblem,
  type GeneratedQuiz,
} from "@/lib/gemini-quiz";
import {
  IMAGE_TYPES,
  KEY_OR_UPGRADE_REQUIRED,
  MAX_IMAGE_BASE64_LENGTH,
  MAX_NOTE_LENGTH,
  type ImageType,
  type QuizResponse,
} from "@/lib/recap";
import { isUuid } from "@/lib/uuid";
import { createClient } from "@/utils/supabase/server";

// Seconds. Leaves room for the Gemini timeout plus the database calls.
export const maxDuration = 60;

const SAVE_FAILED = "Couldn't save your recap. Please try again.";

function fail(status: number, error: string) {
  return NextResponse.json<QuizResponse>({ error }, { status });
}

type QuizInput = {
  /** Null for a solo session. */
  roomId: string | null;
  durationMinutes: number;
  rawNote: string;
  image: { data: string; mimeType: ImageType } | null;
};

/** Returns the validated request, or a message saying what is wrong with it. */
function parseRequest(body: unknown): QuizInput | string {
  if (typeof body !== "object" || body === null) return "Invalid request.";
  const { roomId, durationMinutes, rawNote, imageBase64, mimeType } =
    body as Record<string, unknown>;

  if (roomId !== null && !isUuid(roomId)) return "That room isn't valid.";
  if (
    typeof durationMinutes !== "number" ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 0 ||
    durationMinutes > 2_147_483_647
  ) {
    return "durationMinutes must be a whole number of minutes.";
  }
  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if (note.length > MAX_NOTE_LENGTH) {
    return `Keep your note under ${MAX_NOTE_LENGTH} characters.`;
  }

  let image: QuizInput["image"] = null;
  if (imageBase64) {
    const type = IMAGE_TYPES.find((allowed) => allowed === mimeType);
    if (!type) return "Use a JPEG, PNG or WebP photo.";
    if (
      typeof imageBase64 !== "string" ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)
    ) {
      return "That photo couldn't be read. Try another one.";
    }
    if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      return "That photo is too large. Try another one.";
    }
    image = { data: imageBase64, mimeType: type };
  }
  if (!note && !image) return "Write a note or add a photo first.";
  return { roomId, durationMinutes, rawNote: note, image };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Never log or save this. It is only passed on to Google.
  const userKey = request.headers.get(GEMINI_KEY_HEADER)?.trim() || undefined;
  if (userKey && !looksLikeGeminiKey(userKey)) {
    return fail(400, "That doesn't look like a Gemini key. Check AI Settings.");
  }
  // Signed-out people can make a solo quiz, but only on their own key.
  if (!user && !userKey) return fail(401, "Sign in to save a recap.");

  const input = parseRequest(await request.json().catch(() => null));
  if (typeof input === "string") return fail(400, input);

  if (input.roomId) {
    if (!user) return fail(401, "Sign in to save a recap.");
    // RLS hides rooms from non-members. Checking first avoids a wasted AI call.
    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id")
      .eq("id", input.roomId)
      .maybeSingle();
    if (roomError) {
      console.error("Could not check room:", roomError.message);
      return fail(500, SAVE_FAILED);
    }
    if (!room) return fail(404, "You're not in this room.");
  }

  if (!userKey) {
    // Null means unlimited, for Pro.
    const { data: left, error: limitError } =
      await supabase.rpc("quizzes_left_today");
    if (limitError) {
      console.error("Could not check quiz limit:", limitError.message);
      return fail(500, SAVE_FAILED);
    }
    if (left === 0) return fail(403, KEY_OR_UPGRADE_REQUIRED);
  }

  let quiz: GeneratedQuiz | null;
  try {
    quiz = await generateQuiz(input, userKey ?? process.env.GEMINI_API_KEY);
  } catch (error) {
    const keyProblem = userKey ? ownKeyProblem(error) : null;
    if (keyProblem) return fail(422, keyProblem);
    // With someone's own key, only the kind of error is logged, to be safe.
    console.error(
      "Gemini quiz failed:",
      userKey ? (error instanceof Error ? error.name : "unknown") : error,
    );
    return fail(502, "The quiz didn't work this time. Please try again.");
  }
  if (!quiz) {
    return fail(
      422,
      "There wasn't enough to make a quiz from. Try a clearer photo or add a few words.",
    );
  }

  if (!user) {
    return NextResponse.json<QuizResponse>({
      isGuest: true,
      study_kit: quiz.studyKit,
    });
  }

  const { data, error } = await supabase
    .from("recaps")
    .insert({
      room_id: input.roomId,
      user_id: user.id,
      duration_minutes: input.durationMinutes,
      raw_note: input.rawNote,
      focus_tag: quiz.focusTag,
      study_kit: quiz.studyKit,
      used_own_key: !!userKey,
    })
    .select()
    .single();
  if (error) {
    console.error("Could not save recap:", error.message);
    return fail(500, `${SAVE_FAILED} (Code ${error.code})`);
  }

  return NextResponse.json<QuizResponse>(data, { status: 201 });
}
