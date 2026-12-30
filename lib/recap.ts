import type { Recap } from "@/types/database";

/** Shared by the recap form and the API route that validates it. */
export const MAX_NOTE_LENGTH = 4000;

export type RecapRequest = {
  roomId: string;
  durationMinutes: number;
  rawNote: string;
};

export type RecapResponse = Recap | { error: string };
