"use client";

import { AudioLines, CloudRain, type LucideIcon } from "lucide-react";
import { useCatSounds } from "@/hooks/use-cat-sounds";
import type { CatSound } from "@/lib/cat-sounds";
import type { CatLook } from "@/lib/cats";
import { CatBody, type CatPose } from "./cat-body";
import { HouseRoom } from "./house-room";

const SOUNDS: { id: CatSound; label: string; icon: LucideIcon }[] = [
  { id: "purr", label: "Purring", icon: AudioLines },
  { id: "rain", label: "Rain", icon: CloudRain },
];

function SoundButtons() {
  const { playing, toggle } = useCatSounds();
  return (
    <div
      role="group"
      aria-label="Sounds"
      className="absolute right-3 bottom-3 flex flex-col gap-2 sm:flex-row"
    >
      {SOUNDS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={playing.includes(id)}
          onClick={() => toggle(id)}
          className="glass inline-flex size-11 touch-manipulation items-center justify-center gap-2 rounded-full sm:w-auto sm:px-4 text-sm font-bold aria-pressed:bg-accent aria-pressed:text-accent-ink"
        >
          <Icon className="size-5" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

function Bubble({ speech, isSad }: { speech: string; isSad: boolean }) {
  return (
    <div className="absolute inset-x-3 top-3 flex flex-col items-center">
      <p
        role="status"
        className={`cat-bubble flex max-w-sm items-center gap-2.5 px-5 py-2.5 text-center leading-snug font-bold text-balance ${isSad ? "rounded-[2rem]" : "rounded-3xl"}`}
      >
        {isSad && (
          <span className="cat-heart text-3xl leading-none" aria-hidden="true">
            💔
          </span>
        )}
        {speech}
      </p>
      {/* Small puffs make it a thought cloud. */}
      <span className="cat-bubble mt-1.5 -ml-8 size-4 rounded-full" />
      <span className="cat-bubble mt-1 -ml-12 size-2.5 rounded-full" />
    </div>
  );
}

type CatHouseProps = {
  look: CatLook;
  pose: CatPose;
  /** What the cat is thinking. Leave out while it isn't known yet. */
  speech?: string | null;
  hasSounds?: boolean;
  className?: string;
};

export function CatHouse({
  look,
  pose,
  speech,
  hasSounds = false,
  className = "h-80 sm:h-96",
}: CatHouseProps) {
  return (
    <div
      className={`relative isolate shrink-0 overflow-hidden rounded-[2rem] border border-line shadow-xl shadow-black/20 ${className}`}
    >
      <svg
        viewBox="-165 0 720 440"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        className="absolute inset-0 -z-10 size-full"
      >
        <HouseRoom />
        <g transform="translate(172 384)">
          <CatBody look={look} pose={pose} />
          {pose === "sleep" && (
            <g className="cat-zzz" fill="#ffe8c4" fontWeight="800">
              <text x="-4" y="-112" fontSize="19">
                z
              </text>
              <text x="12" y="-128" fontSize="25">
                z
              </text>
              <text x="32" y="-146" fontSize="32">
                z
              </text>
            </g>
          )}
        </g>
      </svg>
      {speech && <Bubble speech={speech} isSad={pose === "sad"} />}
      {hasSounds && <SoundButtons />}
    </div>
  );
}
