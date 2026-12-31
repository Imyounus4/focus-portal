"use client";

import { useEffect, useState } from "react";
import type { CatMood } from "@/lib/cat-mood";
import { CatBody } from "./cat-body";
import type { SceneProps } from "./cozy-cat-stage";
import {
  BackLayer,
  Cushion,
  HouseDefs,
  LampGlow,
  MidLayer,
} from "./house-room";
import { CAT_SPOT, SCENE_SVG } from "./scene-frame";

const FADE_MS = 150;

/** The previous mood, kept only while it fades out. */
function useFadingMood(mood: CatMood): CatMood | null {
  const [moods, setMoods] = useState<{
    current: CatMood;
    previous: CatMood | null;
  }>({ current: mood, previous: null });
  if (moods.current !== mood) {
    setMoods({ current: mood, previous: moods.current });
  }

  useEffect(() => {
    if (!moods.previous) return;
    const timeout = setTimeout(
      () => setMoods(({ current }) => ({ current, previous: null })),
      FADE_MS,
    );
    return () => clearTimeout(timeout);
  }, [moods]);

  return moods.previous;
}

/**
 * Low Power mode, and what shows while Rich mode loads. It only uses CSS: no
 * animation frames, listeners or particles.
 */
export function StaticScene({ look, mood }: SceneProps) {
  const previous = useFadingMood(mood);
  return (
    <svg {...SCENE_SVG} className={`${SCENE_SVG.className} cat-stage-static`}>
      <HouseDefs />
      <BackLayer />
      <MidLayer />
      <g className="lamp-glow">
        <LampGlow />
      </g>
      <Cushion />
      <g transform={`translate(${CAT_SPOT.x} ${CAT_SPOT.y})`}>
        {previous && (
          <g key={previous} className="cat-fade-out">
            <CatBody look={look} mood={previous} />
          </g>
        )}
        <g key={mood} className={previous ? "cat-fade-in" : undefined}>
          {/* The sleeping cat breathes by itself, so its head can stay still. */}
          <g className={mood === "asleep" ? undefined : "cat-breathe"}>
            <CatBody look={look} mood={mood} />
          </g>
          {mood === "asleep" && (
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
      </g>
    </svg>
  );
}
