import type { Recap } from "@/types/database";
import type { StudyKit } from "./study-kit";

/** Shared by the recap form and the API route that validates it. */
export const MAX_NOTE_LENGTH = 4000;

/** Keep in step with quizzes_left_today() in 20261231040000_study_kits.sql. */
export const FREE_DAILY_QUIZZES = 5;

/** Vercel refuses requests over 4.5 MB, so this leaves room for the rest. */
export const MAX_IMAGE_BASE64_LENGTH = 4_000_000;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** The error code when someone has no key and no free quizzes left. */
export const KEY_OR_UPGRADE_REQUIRED = "byok_or_upgrade_required";

export type QuizRequest = {
  /** Null for a solo session. */
  roomId: string | null;
  durationMinutes: number;
  /** May be empty when there is a photo. */
  rawNote: string;
  imageBase64?: string;
  mimeType?: ImageType;
};

/** Made with a signed-out person's own key. It isn't saved anywhere. */
export type GuestQuiz = { isGuest: true; study_kit: StudyKit };

export type QuizResponse = Recap | GuestQuiz | { error: string };
