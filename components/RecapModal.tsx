"use client";

import { KeyRound, LoaderCircle, Sparkles, X } from "lucide-react";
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
import { FormMessage } from "./form-message";
import { PhotoPicker } from "./photo-picker";
import { SettingsModal } from "./SettingsModal";
import { primaryButton, secondaryButton } from "./styles";

const LIMIT_REACHED = `You've used today's ${FREE_DAILY_QUIZZES} free quizzes. Add your own free Gemini key to keep going.`;

type RecapModalProps = {
  roomId: string;
  isOpen: boolean;
  durationMinutes: number;
  /** Resets the timer once the session is over. */
  onReset: () => void;
  onSaved: () => void;
  onClose: () => void;
};

export function RecapModal({
  roomId,
  isOpen,
  durationMinutes,
  onReset,
  onSaved,
  onClose,
}: RecapModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<CompressedImage | null>(null);
  const [error, setError] = useState<string>();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { key: geminiKey } = useGeminiKey();
  const [saving, setSaving] = useState<"quiz" | "plain" | null>(null);
  const isSaving = saving !== null;

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  function endSession() {
    setNote("");
    setPhoto(null);
    setError(undefined);
    onReset();
    onClose();
  }

  async function save(kind: "quiz" | "plain") {
    setSaving(kind);
    setError(undefined);
    const recap = { roomId, durationMinutes, rawNote: note.trim() };
    const failure =
      kind === "plain"
        ? await saveWithoutQuiz(recap)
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
    if (failure) {
      setError(failure === KEY_OR_UPGRADE_REQUIRED ? LIMIT_REACHED : failure);
      return;
    }
    endSession();
    onSaved();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save("quiz");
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

          <div className="flex flex-col gap-2">
            <label htmlFor="recap-note" className="text-sm font-medium">
              What did you study?
            </label>
            <textarea
              id="recap-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              readOnly={isSaving}
              rows={4}
              maxLength={MAX_NOTE_LENGTH}
              aria-describedby="recap-note-hint"
              placeholder="Dump messy notes of what you finished (e.g., read ch 3, kinda stuck on sql joins, finished flashcards)..."
              className="w-full resize-none rounded-2xl border border-line bg-background/70 px-4 py-3 text-base placeholder:text-muted"
            />
            <p id="recap-note-hint" className="text-sm text-muted">
              Everyone in this room can see your note and quiz. Your photo is
              only used to make the quiz, and isn&apos;t saved.
            </p>
          </div>

          <PhotoPicker photo={photo} disabled={isSaving} onChange={setPhoto} />

          <FormMessage error={error} />

          <button
            type="submit"
            disabled={isSaving || (!note.trim() && !photo)}
            aria-busy={saving === "quiz"}
            className={primaryButton}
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
              ? "Reading your notes & generating quiz..."
              : "Generate Quiz & Save"}
          </button>
          {error && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void save("plain")}
              className={secondaryButton}
            >
              {saving === "plain" ? "Saving…" : "Save Without a Quiz"}
            </button>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={endSession}
            className={secondaryButton}
          >
            Skip & Reset
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-foreground disabled:opacity-60"
          >
            <KeyRound className="size-4" aria-hidden="true" />
            {geminiKey ? "Using your Gemini key" : "Use your own Gemini key"}
          </button>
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
