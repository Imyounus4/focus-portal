"use client";

import type { CatMood } from "@/lib/cat-mood";
import type { CatLook } from "@/lib/cats";
import { CatBody } from "./cat-body";
import { SoundButton } from "./sound-button";

function Bubble({ speech, isSad }: { speech: string; isSad: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-3 top-4 flex flex-col items-center">
      <p
        role="status"
        className="flex max-w-sm items-center gap-2.5 rounded-3xl bg-surface px-5 py-2.5 text-center leading-snug font-bold text-balance"
      >
        {isSad && (
          <span className="cat-heart text-2xl leading-none" aria-hidden="true">
            💔
          </span>
        )}
        {speech}
      </p>
      {/* Small puffs make it a thought cloud. */}
      <span className="mt-1.5 -ml-8 size-3 rounded-full bg-surface" />
      <span className="mt-1 -ml-12 size-2 rounded-full bg-surface" />
    </div>
  );
}

type CozyCatStageProps = {
  look: CatLook;
  mood: CatMood;
  /** What the cat is thinking. Leave out while it isn't known yet. */
  speech?: string | null;
  hasSounds?: boolean;
  isRound?: boolean;
  className?: string;
};

/** The cat on a plain background. Only CSS moves it. */
export function CozyCatStage({
  look,
  mood,
  speech,
  hasSounds = false,
  isRound = false,
  className = "h-72",
}: CozyCatStageProps) {
  return (
    <div
      className={`relative flex shrink-0 justify-center overflow-hidden bg-stage ${isRound ? "items-center rounded-full" : "items-end rounded-3xl pb-6"} ${className}`}
    >
      <svg
        viewBox="-100 -150 200 156"
        aria-hidden="true"
        className={isRound ? "h-[62%]" : "h-44"}
      >
        <path
          d="M-80 2H80"
          stroke="currentColor"
          strokeOpacity=".2"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g key={mood} className="cat-fade-in">
          <g className="cat-breathe">
            <CatBody look={look} mood={mood} />
          </g>
        </g>
      </svg>
      {speech && <Bubble speech={speech} isSad={mood === "sad"} />}
      {hasSounds && (
        <div
          role="group"
          aria-label="Sounds"
          className="absolute right-3 bottom-3 flex flex-col gap-2 sm:flex-row"
        >
          <SoundButton sound="purr" hasLabel />
          <SoundButton sound="rain" hasLabel />
        </div>
      )}
    </div>
  );
}
