"use client";

import {
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useInView,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef } from "react";
import type { SceneProps } from "./cozy-cat-stage";
import {
  BackLayer,
  Cushion,
  GodRays,
  HouseDefs,
  LampGlow,
  MidLayer,
} from "./house-room";
import { Particles } from "./particles";
import { RichCat } from "./rich-cat";
import { CAT_SPOT, SCENE_SVG } from "./scene-frame";

const SPRING = { stiffness: 60, damping: 18 };

/** Follows the pointer, and scrolling on touch screens. Values are -1 to 1. */
function useParallax() {
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      x.set((event.clientX / window.innerWidth) * 2 - 1);
      y.set((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => y.set(Math.min(1, window.scrollY / 300));
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, [x, y]);

  return { x, y };
}

function useDepth(
  { x, y }: { x: MotionValue<number>; y: MotionValue<number> },
  distance: number,
) {
  return {
    x: useTransform(x, (value) => value * distance),
    y: useTransform(y, (value) => value * distance * 0.4),
  };
}

/** Rich mode. Loaded on demand, and gone completely in Low Power mode. */
export default function RichScene({
  look,
  mood,
  isTimerRunning,
  energyLevel,
}: SceneProps) {
  const sceneRef = useRef<SVGSVGElement>(null);
  const glowRef = useRef<SVGGElement>(null);
  const isVisible = useInView(sceneRef, { initial: true });
  const parallax = useParallax();
  // Near things move against the far ones.
  const back = useDepth(parallax, 9);
  const mid = useDepth(parallax, 3);
  const front = useDepth(parallax, -5);

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Choosing Rich overrides the device's Reduce Motion default. */}
      <MotionConfig reducedMotion="never">
        <svg {...SCENE_SVG} ref={sceneRef} data-rich-scene>
          <HouseDefs />
          <m.g style={back}>
            <BackLayer />
          </m.g>
          <m.g style={mid}>
            <MidLayer />
            <GodRays />
            <g ref={glowRef}>
              <LampGlow />
            </g>
          </m.g>
          <m.g style={front}>
            <Cushion />
            <g transform={`translate(${CAT_SPOT.x} ${CAT_SPOT.y})`}>
              <RichCat
                look={look}
                mood={mood}
                isTimerRunning={isTimerRunning}
                energyLevel={energyLevel}
                isVisible={isVisible}
                onLamp={(brightness) =>
                  glowRef.current?.setAttribute(
                    "opacity",
                    brightness.toFixed(3),
                  )
                }
              />
            </g>
          </m.g>
          {isVisible && <Particles mood={mood} energyLevel={energyLevel} />}
        </svg>
      </MotionConfig>
    </LazyMotion>
  );
}
