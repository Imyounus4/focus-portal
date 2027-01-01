"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useGraphicsMode } from "@/hooks/use-graphics-mode";
import type { CatInputs } from "@/lib/cat-rig";
import type { CatLook } from "@/lib/cats";
import { SoundButton, TiltButton } from "./stage-buttons";
import { StaticScene } from "./static-scene";

// The 3D code is only downloaded in Rich mode, and never runs on the server.
const RichScene = dynamic(() => import("@/components/cat-3d/rich-scene"), {
  ssr: false,
});

/** Both scenes take exactly this, so neither can affect how the app behaves. */
export type SceneProps = CatInputs & { look: CatLook };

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
  isRound?: boolean;
  className?: string;
};

/** The cat's house, in 3D or flat depending on the graphics mode. */
export function CozyCatStage({
  speech,
  hasSounds = false,
  isRound = false,
  className = "h-80 sm:h-96",
  ...scene
}: CozyCatStageProps) {
  const { mode } = useGraphicsMode();
  const [is3DReady, setIs3DReady] = useState(false);
  const isRich = mode === "rich";

  return (
    <div
      className={`relative isolate shrink-0 overflow-hidden ${isRound ? "rounded-full" : "rounded-[2rem] border border-line shadow-xl shadow-black/20"} ${className}`}
    >
      {isRich && <RichScene {...scene} onReadyChange={setIs3DReady} />}
      {/* Covers for the 3D scene while it loads, or if it can't run here. */}
      {!(isRich && is3DReady) && <StaticScene {...scene} />}
      {isRich && is3DReady && hasSounds && (
        <TiltButton className="absolute bottom-3 left-3" />
      )}
      {speech && <Bubble speech={speech} isSad={scene.mood === "sad"} />}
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
