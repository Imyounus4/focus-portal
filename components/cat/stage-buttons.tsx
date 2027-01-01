"use client";

import { AudioLines, CloudRain, Move3d } from "lucide-react";
import { useCatSounds } from "@/hooks/use-cat-sounds";
import { useTiltPermission } from "@/hooks/use-tilt";
import type { CatSound } from "@/lib/cat-sounds";

const SOUNDS = {
  purr: { label: "Purring", icon: AudioLines },
  rain: { label: "Rain", icon: CloudRain },
};

type SoundButtonProps = {
  sound: CatSound;
  className?: string;
  /** Shows the name too on wider screens. */
  hasLabel?: boolean;
};

export function SoundButton({
  sound,
  className = "",
  hasLabel = false,
}: SoundButtonProps) {
  const { playing, toggle } = useCatSounds();
  const { label, icon: Icon } = SOUNDS[sound];
  return (
    <button
      type="button"
      aria-pressed={playing.includes(sound)}
      onClick={() => toggle(sound)}
      className={`glass inline-flex size-11 touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-bold aria-pressed:bg-accent aria-pressed:text-accent-ink ${hasLabel ? "sm:w-auto sm:px-4" : ""} ${className}`}
    >
      <Icon className="size-5" aria-hidden="true" />
      <span className={hasLabel ? "sr-only sm:not-sr-only" : "sr-only"}>
        {label}
      </span>
    </button>
  );
}

type TiltButtonProps = { className?: string; isIconOnly?: boolean };

/** For iPhone and iPad, which ask before sharing tilt. */
export function TiltButton({
  className = "",
  isIconOnly = false,
}: TiltButtonProps) {
  const { needsAsking, ask } = useTiltPermission();
  if (!needsAsking) return null;
  return (
    <button
      type="button"
      onClick={() => void ask()}
      className={`glass inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-bold ${isIconOnly ? "w-11" : "px-4"} ${className}`}
    >
      <Move3d className="size-5" aria-hidden="true" />
      <span className={isIconOnly ? "sr-only" : undefined}>Tilt</span>
    </button>
  );
}
