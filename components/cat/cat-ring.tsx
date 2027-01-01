"use client";

import { useGraphicsMode } from "@/hooks/use-graphics-mode";
import { ProgressRing } from "../progress-ring";
import { CozyCatStage, type SceneProps } from "./cozy-cat-stage";
import { SoundButton, TiltButton } from "./stage-buttons";

type CatRingProps = SceneProps & {
  /** From 0 to 1. */
  progress: number;
  /** While focusing, only the sounds stay. */
  isFocusing: boolean;
};

/** The cat's house inside the timer's ring, with sounds in the corners. */
export function CatRing({ progress, isFocusing, ...scene }: CatRingProps) {
  const { mode } = useGraphicsMode();
  return (
    // Shrinks on short screens, so the time and buttons fit without scrolling.
    <div className="relative size-[clamp(9rem,100dvh-26.5rem,18.5rem)] shrink-0">
      <ProgressRing progress={progress} thickness={4} />
      <CozyCatStage {...scene} isRound className="absolute! inset-[6.5%]" />
      {mode === "rich" && !isFocusing && (
        <TiltButton isIconOnly className="absolute top-0 -left-3" />
      )}
      <SoundButton sound="purr" className="absolute bottom-0 -left-3" />
      <SoundButton sound="rain" className="absolute -right-3 bottom-0" />
    </div>
  );
}
