"use client";

import { Camera, ImagePlus, LoaderCircle, X } from "lucide-react";
import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { compressImage, type CompressedImage } from "@/lib/compress-image";
import { FormMessage } from "./form-message";
import { secondaryButton } from "./styles";

type PhotoPickerProps = {
  photo: CompressedImage | null;
  disabled: boolean;
  onChange: (photo: CompressedImage | null) => void;
};

/** Takes or uploads a photo of notes, and shrinks it before it is sent. */
export function PhotoPicker({ photo, disabled, onChange }: PhotoPickerProps) {
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<string>();

  async function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError(undefined);
    setIsReading(true);
    try {
      onChange(await compressImage(file));
    } catch {
      setError("That photo couldn't be opened. Try a JPEG or PNG.");
    }
    setIsReading(false);
    // Lets the same photo be picked again after removing it.
    input.value = "";
  }

  if (photo) {
    return (
      <div className="relative">
        <Image
          src={photo.dataUrl}
          alt="Your notes"
          width={600}
          height={320}
          unoptimized
          className="h-40 w-full rounded-2xl border border-line object-cover"
        />
        <button
          type="button"
          aria-label="Remove photo"
          disabled={disabled}
          onClick={() => onChange(null)}
          className="absolute top-2 right-2 flex size-11 touch-manipulation items-center justify-center rounded-full bg-background/90 disabled:opacity-60"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const isBusy = disabled || isReading;
  const label = `${secondaryButton} flex-1 cursor-pointer px-3! text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-60`;
  const input = {
    type: "file",
    accept: "image/*",
    disabled: isBusy,
    onChange: handlePick,
    className: "sr-only",
  } as const;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3">
        {/* `capture` opens the camera directly, so it can't also pick a saved
            photo. Only touch devices get it. */}
        <label className={`${label} hidden! pointer-coarse:inline-flex!`}>
          <Camera className="size-5 shrink-0" aria-hidden="true" />
          Take Photo
          <input {...input} capture="environment" />
        </label>
        <label className={label}>
          {isReading ? (
            <LoaderCircle
              className="size-5 shrink-0 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <ImagePlus className="size-5 shrink-0" aria-hidden="true" />
          )}
          Upload<span className="sr-only"> a photo of your notes</span>
          <input {...input} />
        </label>
      </div>
      <FormMessage error={error} />
    </div>
  );
}
