"use client";

import { LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatMinutes } from "@/lib/duration";
import { UPGRADE_REQUIRED } from "@/lib/plans";
import {
  MAX_NOTE_LENGTH,
  type RecapRequest,
  type RecapResponse,
} from "@/lib/recap";
import { FormMessage } from "./form-message";
import { primaryButton, secondaryButton } from "./styles";

const FAILED = "Couldn't save your recap. Check your connection and try again.";

type RecapModalProps = {
  roomId: string;
  isOpen: boolean;
  durationMinutes: number;
  /** Resets the timer once the session is over. */
  onReset: () => void;
  onSaved: () => void;
  onUpgradeRequired: () => void;
  onClose: () => void;
};

/** Returns an error message, or null once the recap is saved. */
async function saveRecap(body: RecapRequest): Promise<string | null> {
  try {
    const response = await fetch("/api/recap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    const result = (await response.json()) as RecapResponse;
    return "error" in result ? result.error : FAILED;
  } catch {
    return FAILED;
  }
}

export function RecapModal({
  roomId,
  isOpen,
  durationMinutes,
  onReset,
  onSaved,
  onUpgradeRequired,
  onClose,
}: RecapModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  function endSession() {
    setNote("");
    setError(undefined);
    onReset();
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setError(undefined);
    const failure = await saveRecap({
      roomId,
      durationMinutes,
      rawNote: note.trim(),
    });
    setIsSaving(false);
    if (failure === UPGRADE_REQUIRED) {
      onUpgradeRequired();
      return;
    }
    if (failure) {
      setError(failure);
      return;
    }
    endSession();
    onSaved();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="recap-title"
      // Escape would otherwise hide a save that is still running.
      onCancel={(event) => isSaving && event.preventDefault()}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2.5rem)] max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-foreground backdrop:bg-black/70"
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
            What did you get done?
          </label>
          <textarea
            id="recap-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            readOnly={isSaving}
            required
            rows={5}
            maxLength={MAX_NOTE_LENGTH}
            aria-describedby="recap-note-hint"
            placeholder="Dump messy notes of what you finished (e.g., read ch 3, kinda stuck on sql joins, finished flashcards)..."
            className="w-full resize-none rounded-xl border border-line bg-background px-4 py-3 text-base placeholder:text-muted"
          />
          <p id="recap-note-hint" className="text-sm text-muted">
            Everyone in this room can see your recap and your note.
          </p>
        </div>

        <FormMessage error={error} />

        <button
          type="submit"
          disabled={isSaving || !note.trim()}
          aria-busy={isSaving}
          className={primaryButton}
        >
          {isSaving ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-5" aria-hidden="true" />
          )}
          {isSaving ? "Writing your recap…" : "Generate AI Recap & Save"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={endSession}
          className={secondaryButton}
        >
          Skip & Reset
        </button>
      </form>
    </dialog>
  );
}
