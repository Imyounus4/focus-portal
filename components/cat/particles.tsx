"use client";

import { AnimatePresence, m } from "motion/react";
import type { CatMood } from "@/lib/cat-mood";

/** Everything floating about at once stays within this. */
export const MAX_PARTICLES = 15;

const MOTES = [
  [70, 250],
  [128, 170],
  [206, 236],
  [250, 150],
  [300, 268],
  [340, 190],
  [24, 180],
];
const LETTERS = [
  { x: 168, size: 19 },
  { x: 184, size: 25 },
  { x: 204, size: 32 },
];
const SPARKLES = [
  [96, 250],
  [252, 236],
  [118, 196],
  [232, 184],
  [88, 306],
  [262, 300],
  [150, 172],
  [204, 164],
];
const MIN_SPARKLES = 5;

function DustMotes() {
  return MOTES.map(([x, y], i) => (
    <m.circle
      key={i}
      data-particle
      cx={x}
      cy={y}
      r={1.4 + (i % 3) * 0.6}
      fill="#ffe9bf"
      initial={{ opacity: 0 }}
      animate={{
        opacity: [0, 0.75, 0],
        x: [0, i % 2 ? 16 : -14],
        y: [12, -30],
      }}
      transition={{
        duration: 9 + i,
        delay: i * 1.1,
        repeat: Infinity,
        ease: "linear",
      }}
    />
  ));
}

function DriftingZs() {
  return LETTERS.map(({ x, size }, i) => (
    <m.text
      key={i}
      data-particle
      x={x}
      y={272}
      fontSize={size}
      fontWeight="800"
      fill="#ffe8c4"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0], x: [0, 10, 4], y: [0, -58] }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 4.2, delay: i * 1.4, repeat: Infinity }}
    >
      z
    </m.text>
  ));
}

function Sparkles({ count }: { count: number }) {
  return SPARKLES.slice(0, count).map(([x, y], i) => (
    // The outer group places it, because Motion takes over the inner one.
    <g key={i} transform={`translate(${x} ${y})`}>
      <m.path
        data-particle
        d="M0-8Q1.5-1.5 8 0 1.5 1.5 0 8-1.5 1.5-8 0-1.5-1.5 0-8Z"
        fill={i % 2 ? "#ffd36b" : "#fff0c8"}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [0, 1, 0], scale: [0, 1.2, 0], rotate: [0, 70] }}
        exit={{ opacity: 0, transition: { duration: 0.3 } }}
        transition={{
          duration: 1.7,
          delay: i * 0.24,
          repeat: Infinity,
          repeatDelay: 0.5,
        }}
      />
    </g>
  ));
}

type ParticlesProps = { mood: CatMood; energyLevel: number };

export function Particles({ mood, energyLevel }: ParticlesProps) {
  // Finishing a longer stretch earns a few more.
  const sparkleCount = Math.min(
    MAX_PARTICLES - MOTES.length,
    MIN_SPARKLES + Math.round(energyLevel * (SPARKLES.length - MIN_SPARKLES)),
  );
  return (
    <>
      <DustMotes />
      <AnimatePresence mode="wait" initial={false}>
        {mood === "asleep" && (
          <m.g key="asleep">
            <DriftingZs />
          </m.g>
        )}
        {mood === "happy" && (
          <m.g key="happy">
            <Sparkles count={sparkleCount} />
          </m.g>
        )}
      </AnimatePresence>
    </>
  );
}
