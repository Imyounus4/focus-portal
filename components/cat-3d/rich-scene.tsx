"use client";

import { ContactShadows, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  NeutralToneMapping,
  type Group,
  type PointLight,
  type Sprite,
} from "three";
import type { SceneProps } from "@/components/cat/cozy-cat-stage";
import { CameraRig } from "./camera-rig";
import { Mochi } from "./mochi";
import { Motes } from "./motes";
import { useHousePalette } from "./palette";
import { Room } from "./room";

let isSupported: boolean | undefined;

function supportsWebGL(): boolean {
  if (isSupported !== undefined) return isSupported;
  const context = document.createElement("canvas").getContext("webgl2");
  isSupported = !!context;
  // Browsers only allow a few at once.
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return isSupported;
}

/** Reports once something is really on the screen. */
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onDrawn();
  });
  return null;
}

type RichSceneProps = SceneProps & {
  /** True while the 3D scene is showing. The flat one covers for it until then. */
  onReadyChange: (isReady: boolean) => void;
};

/** Rich mode: the 3D cat and its room. Never loaded in Low Power mode. */
export default function RichScene({
  look,
  mood,
  isTimerRunning,
  energyLevel,
  onReadyChange,
}: RichSceneProps) {
  const palette = useHousePalette();
  const frameRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<Group>(null);
  const isInView = useInView(frameRef, { initial: true });
  const [isUsable, setIsUsable] = useState(supportsWebGL);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => () => onReadyChange(false), [onReadyChange]);

  // No 3D on this device, or it was taken away. The flat scene stays.
  if (!isUsable) return null;

  const lampPower = palette.isNight ? 11 : 5;

  function setLamp(brightness: number) {
    const [light, glow] = (glowRef.current?.children ?? []) as [
      PointLight?,
      Sprite?,
    ];
    if (light) light.intensity = brightness * lampPower;
    if (glow) {
      glow.material.opacity = brightness * (palette.isNight ? 0.3 : 0.12);
    }
  }

  return (
    <div
      ref={frameRef}
      data-rich-scene
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <Canvas
        shadows="percentage"
        // Stops drawing completely when scrolled away.
        frameloop={isInView ? "always" : "never"}
        dpr={isSlow ? 1 : [1, 1.75]}
        camera={{ fov: 30, near: 1, far: 40, position: [0, 3.3, 12.4] }}
        gl={{ toneMapping: NeutralToneMapping, powerPreference: "low-power" }}
        // Keeps page scrolling smooth: the canvas never needs the pointer.
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", () => {
            // Also fires when we unmount, when this does nothing.
            setIsUsable(false);
            onReadyChange(false);
          });
        }}
      >
        <color attach="background" args={[palette.wallBottom]} />
        <PerformanceMonitor onDecline={() => setIsSlow(true)} />
        <CameraRig />

        <hemisphereLight
          args={[
            palette.isNight ? "#ffeedd" : "#fffaf2",
            palette.isNight ? "#8a5560" : "#e0b090",
            palette.isNight ? 1.9 : 2.2,
          ]}
        />
        {/* The main light, from above and in front. */}
        <directionalLight
          position={[-3.5, 7.5, 7]}
          color={palette.isNight ? "#ffe9d2" : "#fff6e8"}
          intensity={palette.isNight ? 2 : 2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={6}
          shadow-normalBias={0.04}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-4}
        />
        {/* Moonlight or sunshine from the window, catching the cat's edge. */}
        <directionalLight
          position={[-4, 5, -5]}
          color={palette.isNight ? "#b9a8ff" : "#fff3c9"}
          intensity={palette.isNight ? 1.1 : 1.8}
        />
        {/* The lamp's warm edge. */}
        <directionalLight
          position={[5, 3.5, -3.5]}
          color="#ffb765"
          intensity={palette.isNight ? 2.2 : 1}
        />

        <Room palette={palette} glowRef={glowRef} />
        <Mochi
          // A new coat is a new model.
          key={look.coat}
          look={look}
          mood={mood}
          isTimerRunning={isTimerRunning}
          energyLevel={energyLevel}
          onLamp={setLamp}
        />
        <ContactShadows
          position={[0, 0.03, 0.2]}
          scale={5}
          far={0.9}
          blur={2.2}
          opacity={0.5}
          resolution={256}
          color="#4a1c14"
        />
        <Motes mood={mood} energyLevel={energyLevel} />
        <FirstFrame onDrawn={() => onReadyChange(true)} />
      </Canvas>
    </div>
  );
}
