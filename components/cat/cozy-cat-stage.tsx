"use client";

import { AudioLines, CloudRain, Move3d, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useCatSounds } from "@/hooks/use-cat-sounds";
import { useGraphicsMode } from "@/hooks/use-graphics-mode";
import { useTiltPermission } from "@/hooks/use-tilt";
import type { CatInputs } from "@/lib/cat-rig";
import type { CatSound } from "@/lib/cat-sounds";
import type { CatLook } from "@/lib/cats";
import { StaticScene } from "./static-scene";

// The 3D code is only downloaded in Rich mode, and never runs on the server.
const RichScene = dynamic(() => import("@/components/cat-3d/rich-scene"), {
  ssr: false,
});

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

/** For iPhone and iPad, which ask before sharing tilt. */
function TiltButton() {
  const { needsAsking, ask } = useTiltPermission();
  if (!needsAsking) return null;
  return (
    <button
      type="button"
      onClick={() => void ask()}
      className="glass absolute bottom-3 left-3 inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-full px-4 text-sm font-bold"
    >
      <Move3d className="size-5" aria-hidden="true" />
      Tilt
    </button>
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

/** The cat's house, in 3D or flat depending on the graphics mode. */
export function CozyCatStage({
  speech,
  hasSounds = false,
  className = "h-80 sm:h-96",
  ...scene
}: CozyCatStageProps) {
  const { mode } = useGraphicsMode();
  const [is3DReady, setIs3DReady] = useState(false);
  const isRich = mode === "rich";

  return (
    <div
      className={`relative isolate shrink-0 overflow-hidden rounded-[2rem] border border-line shadow-xl shadow-black/20 ${className}`}
    >
      {isRich && <RichScene {...scene} onReadyChange={setIs3DReady} />}
      {/* Covers for the 3D scene while it loads, or if it can't run here. */}
      {!(isRich && is3DReady) && <StaticScene {...scene} />}
      {isRich && is3DReady && hasSounds && <TiltButton />}
      {speech && <Bubble speech={speech} isSad={scene.mood === "sad"} />}
      {hasSounds && <SoundButtons />}
    </div>
  );
}
