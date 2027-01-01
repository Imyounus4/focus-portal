"use client";

import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useGeminiKey } from "@/hooks/use-gemini-key";
import type { FormState } from "@/lib/form-state";
import { looksLikeGeminiKey } from "@/lib/gemini-key";
import { FormMessage } from "./form-message";
import { ReminderSwitch } from "./reminder-switch";
import { primaryButton, secondaryButton } from "./styles";
import { TextField } from "./text-field";

type SettingsModalProps = { isOpen: boolean; onClose: () => void };

/** Daily reminders, and their own Gemini key, which stays in this browser. */
export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { key, saveKey } = useGeminiKey();
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState<FormState>({});

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next = draft.trim();
    if (!looksLikeGeminiKey(next)) {
      setMessage({ error: "That doesn't look like a Gemini key." });
      return;
    }
    if (!saveKey(next)) {
      setMessage({ error: "This browser won't let us save your key." });
      return;
    }
    setDraft("");
    setMessage({ notice: "Key saved in this browser." });
  }

  function handleClear() {
    saveKey(null);
    setDraft("");
    setMessage({ notice: "Key cleared." });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      onClose={() => {
        setDraft("");
        setMessage({});
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2.5rem)] max-w-lg overflow-y-auto rounded-3xl border border-line p-5 text-foreground backdrop:bg-black/70"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <h2 id="settings-title" className="text-xl font-bold">
            Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => dialogRef.current?.close()}
            className="-mt-2 -mr-2 flex size-12 shrink-0 items-center justify-center rounded-xl text-muted hover:text-foreground"
          >
            <X className="size-6" aria-hidden="true" />
          </button>
        </div>

        {/* Checks again each time it opens. */}
        {isOpen && <ReminderSwitch />}

        <TextField
          name="gemini_key"
          label="AI Key (Optional - BYOK)"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            key ? `Saved key ending in ${key.slice(-4)}` : "Paste your key"
          }
          hint="Your key stays in this browser. It is sent only when making a quiz, and we never save it. Clear it on shared devices."
        />

        <div className="flex flex-col items-start gap-1 text-sm text-muted">
          <p>
            Paste your free Gemini key to generate unlimited photo quizzes using
            your own quota.
          </p>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-accent underline underline-offset-4"
          >
            Get a key from Google AI Studio
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>

        <FormMessage {...message} />

        <button
          type="submit"
          disabled={!draft.trim()}
          className={primaryButton}
        >
          Save Key
        </button>
        {key && (
          <button
            type="button"
            onClick={handleClear}
            className={secondaryButton}
          >
            Clear Key
          </button>
        )}
      </form>
    </dialog>
  );
}
