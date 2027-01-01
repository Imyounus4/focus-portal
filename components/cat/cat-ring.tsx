import type { CatMood } from "@/lib/cat-mood";
import type { CatLook } from "@/lib/cats";
import { ProgressRing } from "../progress-ring";
import { CozyCatStage } from "./cozy-cat-stage";
import { SoundButton } from "./sound-button";

type CatRingProps = {
  look: CatLook;
  mood: CatMood;
  /** From 0 to 1. */
  progress: number;
};

/** The cat inside the timer's ring, with sounds in the corners. */
export function CatRing({ look, mood, progress }: CatRingProps) {
  return (
    // Shrinks on short screens, so the time and buttons fit without scrolling.
    <div className="relative size-[clamp(7.5rem,100dvh-29.5rem,18.5rem)] shrink-0">
      <ProgressRing progress={progress} thickness={4} />
      <CozyCatStage
        look={look}
        mood={mood}
        isRound
        className="absolute! inset-[5%]"
      />
      <SoundButton sound="purr" className="absolute bottom-0 -left-3" />
      <SoundButton sound="rain" className="absolute -right-3 bottom-0" />
    </div>
  );
}
