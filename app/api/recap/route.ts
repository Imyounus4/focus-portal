import { NextResponse } from "next/server";
import { generateRecap, type GeneratedRecap } from "@/lib/gemini-recap";
import { UPGRADE_REQUIRED } from "@/lib/plans";
import {
  MAX_NOTE_LENGTH,
  type RecapRequest,
  type RecapResponse,
} from "@/lib/recap";
import { isUuid } from "@/lib/uuid";
import { createClient } from "@/utils/supabase/server";

// Seconds. Leaves room for the Gemini timeout plus the database calls.
export const maxDuration = 40;

function fail(status: number, error: string) {
  return NextResponse.json<RecapResponse>({ error }, { status });
}

/** Returns the validated request, or a message saying what is wrong with it. */
function parseRequest(body: unknown): RecapRequest | string {
  if (typeof body !== "object" || body === null) return "Invalid request.";
  const { roomId, durationMinutes, rawNote } = body as Record<string, unknown>;

  if (!isUuid(roomId)) return "A valid roomId is required.";
  if (
    typeof durationMinutes !== "number" ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 0 ||
    durationMinutes > 2_147_483_647
  ) {
    return "durationMinutes must be a whole number of minutes.";
  }
  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if (!note) return "Write a note first.";
  if (note.length > MAX_NOTE_LENGTH) {
    return `Keep your note under ${MAX_NOTE_LENGTH} characters.`;
  }
  return { roomId, durationMinutes, rawNote: note };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "Sign in to save a recap.");

  const input = parseRequest(await request.json().catch(() => null));
  if (typeof input === "string") return fail(400, input);
  const { roomId, durationMinutes, rawNote } = input;

  // RLS hides rooms from non-members. Checking first avoids a wasted AI call.
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id")
    .eq("id", roomId)
    .maybeSingle();
  if (roomError) {
    console.error("Could not check room:", roomError.message);
    return fail(500, "Couldn't save your recap. Please try again.");
  }
  if (!room) return fail(404, "You're not in this room.");

  // Checked before calling Gemini. The database checks again on insert.
  const { data: recapsLeft, error: limitError } =
    await supabase.rpc("recaps_left_today");
  if (limitError) {
    console.error("Could not check recap limit:", limitError.message);
    return fail(500, "Couldn't save your recap. Please try again.");
  }
  if (recapsLeft === 0) return fail(403, UPGRADE_REQUIRED);

  let recap: GeneratedRecap;
  try {
    recap = await generateRecap(rawNote, durationMinutes);
  } catch (error) {
    console.error("Gemini request failed:", error);
    return fail(502, "The AI recap didn't work. Please try again.");
  }

  const { data, error } = await supabase
    .from("recaps")
    .insert({
      room_id: roomId,
      user_id: user.id,
      duration_minutes: durationMinutes,
      raw_note: rawNote,
      ai_summary: recap.summary,
      focus_tag: recap.focusTag,
    })
    .select()
    .single();
  if (error?.message === UPGRADE_REQUIRED) return fail(403, UPGRADE_REQUIRED);
  if (error) {
    console.error("Could not save recap:", error.message);
    return fail(500, "Couldn't save your recap. Please try again.");
  }

  return NextResponse.json<RecapResponse>(data, { status: 201 });
}
