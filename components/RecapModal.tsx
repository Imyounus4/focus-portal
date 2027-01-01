"use client";

import {
  ChevronRight,
  KeyRound,
  LoaderCircle,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatMinutes } from "@/lib/duration";
import { useGeminiKey } from "@/hooks/use-gemini-key";
import type { CompressedImage } from "@/lib/compress-image";
import {
  FREE_DAILY_QUIZZES,
  KEY_OR_UPGRADE_REQUIRED,
  MAX_NOTE_LENGTH,
} from "@/lib/recap";
import { saveWithoutQuiz, saveWithQuiz } from "@/lib/save-recap";
import type { StudyKit } from "@/lib/study-kit";
import { FormMessage } from "./form-message";
import { PhotoPicker } from "./photo-picker";
import { SettingsModal } from "./SettingsModal";
import { StudyKitCard } from "./StudyKitCard";
import { primaryButton, secondaryButton } from "./styles";

const LIMIT_REACHED = `You've used today's ${FREE_DAILY_QUIZZES} free quizzes. Add your own free Gemini key to keep going.`;

type RecapModalProps = {
  /** Null for a solo session. */
  roomId: string | null;
  /** Signed out: nothing can be saved, and a quiz needs their own key. */
  isGuest?: boolean;
  isOpen: boolean;
  durationMinutes: number;
  /** Starts off the note, until it is changed. */
  initialNote?: string;
  /** Resets the timer once the session is over. */
  onReset: () => void;
  onSaved: () => void;
  onClose: () => void;
};

export function RecapModal({
  roomId,
  isGuest = false,
  isOpen,
  durationMinutes,
  initialNote = "",
  onReset,
  onSaved,
  onClose,
}: RecapModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Null until they type.
  const [draft, setDraft] = useState<string | null>(null);
  const note = draft ?? initialNote;
  const [photo, setPhoto] = useState<CompressedImage | null>(null);
  const [error, setError] = useState<string>();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { key: geminiKey } = useGeminiKey();
  const [saving, setSaving] = useState<"quiz" | "plain" | null>(null);
  const isSaving = saving !== null;
  const [guestKit, setGuestKit] = useState<StudyKit | null>(null);
  const canMakeQuiz = !isGuest || geminiKey !== null;

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  function endSession() {
    setDraft(null);
    setIsMoreOpen(false);
    setPhoto(null);
    setGuestKit(null);
    setError(undefined);
    onReset();
    onClose();
  }

  async function save(kind: "quiz" | "plain") {
    setSaving(kind);
    setError(undefined);
    const recap = { roomId, durationMinutes, rawNote: note.trim() };
    const result =
      kind === "plain"
        ? { error: await saveWithoutQuiz(recap), guestKit: null }
        : await saveWithQuiz(
            {
              ...recap,
              ...(photo && {
                imageBase64: photo.base64,
                mimeType: photo.mimeType,
              }),
            },
            geminiKey,
          );
    setSaving(null);
    if (result.error !== null) {
      const isOverLimit = result.error === KEY_OR_UPGRADE_REQUIRED;
      setError(isOverLimit ? LIMIT_REACHED : result.error);
      // That's where the key goes.
      if (isOverLimit) setIsMoreOpen(true);
      return;
    }
    if (result.guestKit) {
      setGuestKit(result.guestKit);
      return;
    }
    endSession();
    onSaved();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(isGuest ? "quiz" : "plain");
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="recap-title"
        // Escape would otherwise hide a save that is still running.
        onCancel={(event) => isSaving && event.preventDefault()}
        onClose={onClose}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2.5rem)] max-w-lg overflow-y-auto rounded-3xl border border-line p-5 text-foreground backdrop:bg-black/70"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="recap-title" className="text-xl font-bold">
                Session complete
              </h2>
              <p className="text-muted">
                You focused for{" "}
                <strong className="text-foreground">
                  {formatMinutes(durationMinutes)}
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              aria-label="Close and keep my time"
              disabled={isSaving}
              onClick={onClose}
              className="-mt-2 -mr-2 flex size-12 shrink-0 items-center justify-center rounded-xl text-muted hover:text-foreground disabled:opacity-60"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>

          {guestKit ? (
            <>
              <StudyKitCard kit={guestKit} />
              <p className="text-sm text-muted">
                This quiz isn&apos;t saved, so it goes when you tap Done.
              </p>
              <button
                type="button"
                onClick={endSession}
                className={primaryButton}
              >
                Done
              </button>
            </>
          ) : (
            <>
              {/* Signed out without a key, a note couldn't be used. */}
              {canMakeQuiz && (
                <div className="flex flex-col gap-2">
                  <label htmlFor="recap-note" className="text-sm font-medium">
                    What did you study?
                  </label>
                  <textarea
                    id="recap-note"
                    value={note}
                    onChange={(event) => setDraft(event.target.value)}
                    readOnly={isSaving}
                    rows={3}
                    maxLength={MAX_NOTE_LENGTH}
                    aria-describedby="recap-note-hint"
                    placeholder="A rough note is enough."
                    className="w-full resize-none rounded-2xl border border-line bg-background/70 px-4 py-3 text-base placeholder:text-muted"
                  />
                  <p id="recap-note-hint" className="text-sm text-muted">
                    {roomId
                      ? "Everyone in this room can choose to see your note and quiz."
                      : isGuest
                        ? "Nothing here is saved while you're signed out."
                        : "Only you can see your note and quiz."}
                  </p>
                </div>
              )}
              {photo && (
                <PhotoPicker
                  photo={photo}
                  disabled={isSaving}
                  onChange={setPhoto}
                />
              )}

              <FormMessage error={error} />

              {isGuest ? (
                <>
                  <p className="text-muted">
                    Sign in to save this session and get flashcards. Your time
                    will be waiting.
                  </p>
                  <Link href="/login?next=/" className={primaryButton}>
                    Sign In to Save
                  </Link>
                </>
              ) : (
                <button
                  type="submit"
                  disabled={isSaving}
                  aria-busy={saving === "plain"}
                  className={primaryButton}
                >
                  {saving === "plain" ? "Saving…" : "Save"}
                </button>
              )}
              {canMakeQuiz && (
                <button
                  type="button"
                  disabled={isSaving || (!note.trim() && !photo)}
                  aria-busy={saving === "quiz"}
                  onClick={() => void save("quiz")}
                  className={secondaryButton}
                >
                  {saving === "quiz" ? (
                    <LoaderCircle
                      className="size-5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Sparkles className="size-5" aria-hidden="true" />
                  )}
                  {saving === "quiz"
                    ? "Making your quiz…"
                    : isGuest
                      ? "Make a Quiz"
                      : "Save & Make a Quiz"}
                </button>
              )}

              <button
                type="button"
                aria-expanded={isMoreOpen}
                onClick={() => setIsMoreOpen(!isMoreOpen)}
                className="inline-flex min-h-11 touch-manipulation items-center justify-center gap-1 text-sm font-semibold text-muted hover:text-foreground"
              >
                More
                <ChevronRight
                  className={`size-4 transition-transform motion-reduce:transition-none ${isMoreOpen ? "rotate-90" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {isMoreOpen && (
                <div className="flex flex-col gap-3">
                  {canMakeQuiz && !photo && (
                    <div className="flex flex-col gap-2">
                      <PhotoPicker
                        photo={null}
                        disabled={isSaving}
                        onChange={setPhoto}
                      />
                      <p className="text-sm text-muted">
                        A photo of your notes is only used to make the quiz, and
                        isn&apos;t saved.
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setIsSettingsOpen(true)}
                    className={secondaryButton}
                  >
                    <KeyRound className="size-5" aria-hidden="true" />
                    {geminiKey
                      ? "Using Your Gemini Key"
                      : "Use Your Own Gemini Key"}
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={endSession}
                    className={secondaryButton}
                  >
                    Don&apos;t Save
                  </button>
                </div>
              )}
            </>
          )}
        </form>
      </dialog>
      {/* Outside the dialog, because forms can't be nested. */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  );
}
