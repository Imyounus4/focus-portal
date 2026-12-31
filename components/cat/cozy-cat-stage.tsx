"use client";

import { AudioLines, CloudRain, type LucideIcon } from "lucide-react";
import { lazy, Suspense } from "react";
import { useCatSounds } from "@/hooks/use-cat-sounds";
import { useGraphicsMode } from "@/hooks/use-graphics-mode";
import type { CatInputs } from "@/lib/cat-rig";
import type { CatSound } from "@/lib/cat-sounds";
import type { CatLook } from "@/lib/cats";
import { StaticScene } from "./static-scene";

// Only downloaded in Rich mode.
const RichScene = lazy(() => import("./rich-scene"));

/** Both scenes take exactly this, so neither can affect how the app behaves. */
export type SceneProps = CatInputs & { look: CatLook };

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
          className="glass inline-flex size-11 touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-bold aria-pressed:bg-accent aria-pressed:text-accent-ink sm:w-auto sm:px-4"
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
    <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col items-center">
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

type CozyCatStageProps = SceneProps & {
  /** What the cat is thinking. Leave out while it isn't known yet. */
  speech?: string | null;
  hasSounds?: boolean;
  className?: string;
};

/** The cat's house, drawn richly or simply depending on the graphics mode. */
export function CozyCatStage({
  speech,
  hasSounds = false,
  className = "h-80 sm:h-96",
  ...scene
}: CozyCatStageProps) {
  const { mode } = useGraphicsMode();
  const staticScene = <StaticScene {...scene} />;

  return (
    <div
      className={`relative isolate shrink-0 overflow-hidden rounded-[2rem] border border-line shadow-xl shadow-black/20 ${className}`}
    >
      {mode === "rich" ? (
        <Suspense fallback={staticScene}>
          <RichScene {...scene} />
        </Suspense>
      ) : (
        staticScene
      )}
      {speech && <Bubble speech={speech} isSad={scene.mood === "sad"} />}
      {hasSounds && <SoundButtons />}
    </div>
  );
}
