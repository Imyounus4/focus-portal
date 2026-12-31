"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  MathUtils,
  NormalBlending,
  type Sprite,
  type Texture,
} from "three";
import type { CatMood } from "@/lib/cat-mood";
import { glowTexture, letterTexture, sparkleTexture } from "./textures";

/** Everything floating about at once stays within this. */
export const MAX_PARTICLES = 15;

type Mote = { x: number; y: number; z: number; size: number };

const DUST: Mote[] = [
  { x: -2.2, y: 1.2, z: 0.4, size: 0.09 },
  { x: -1.1, y: 2.6, z: -0.6, size: 0.07 },
  { x: 0.6, y: 1.8, z: 1.2, size: 0.08 },
  { x: 1.6, y: 2.9, z: -0.4, size: 0.1 },
  { x: 2.4, y: 1, z: 0.8, size: 0.08 },
  { x: 3, y: 2.2, z: -0.8, size: 0.07 },
  { x: -3, y: 2.2, z: -1, size: 0.1 },
];
const LETTERS: Mote[] = [
  { x: -0.7, y: 1.7, z: 0.9, size: 0.34 },
  { x: -0.5, y: 1.7, z: 0.9, size: 0.46 },
  { x: -0.3, y: 1.7, z: 0.9, size: 0.6 },
];
const SPARKLES: Mote[] = [
  { x: -1.6, y: 1.4, z: 0.8, size: 0.34 },
  { x: 1.7, y: 1.8, z: 0.6, size: 0.3 },
  { x: -1.3, y: 2.8, z: 0.2, size: 0.26 },
  { x: 1.3, y: 3, z: 0.1, size: 0.36 },
  { x: -1.9, y: 0.5, z: 1.1, size: 0.24 },
  { x: 2, y: 0.7, z: 1, size: 0.3 },
  { x: -0.7, y: 3.4, z: 0, size: 0.24 },
  { x: 0.6, y: 3.5, z: 0.1, size: 0.28 },
];
const MIN_SPARKLES = 5;

type SwarmProps = {
  motes: Mote[];
  texture: Texture;
  color: string;
  isOn: boolean;
  seconds: number;
  rise: number;
  isGlowing?: boolean;
  isTwinkling?: boolean;
};

/** Sprites that always face the camera, each on its own part of a loop. */
function Swarm({
  motes,
  texture,
  color,
  isOn,
  seconds,
  rise,
  isGlowing = false,
  isTwinkling = false,
}: SwarmProps) {
  const sprites = useRef<(Sprite | null)[]>([]);
  const strength = useRef(0);
  const time = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    time.current += dt;
    strength.current = MathUtils.damp(strength.current, isOn ? 1 : 0, 5, dt);
    sprites.current.forEach((sprite, i) => {
      if (!sprite) return;
      const { x, y, z, size } = motes[i];
      const life = (time.current / seconds + i / motes.length) % 1;
      const fade = Math.sin(life * Math.PI);
      sprite.visible = strength.current > 0.01;
      sprite.material.opacity = fade * strength.current;
      sprite.position.set(
        x + Math.sin(life * 5 + i) * 0.16,
        y + life * rise,
        z,
      );
      sprite.scale.setScalar(size * (isTwinkling ? fade : 0.7 + life * 0.5));
      if (isTwinkling) sprite.material.rotation = life * 1.2;
    });
  });

  return motes.map((mote, i) => (
    <sprite
      key={i}
      ref={(sprite) => {
        sprites.current[i] = sprite;
      }}
      visible={false}
    >
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        depthWrite={false}
        blending={isGlowing ? AdditiveBlending : NormalBlending}
      />
    </sprite>
  ));
}

type MotesProps = { mood: CatMood; energyLevel: number };

export function Motes({ mood, energyLevel }: MotesProps) {
  const textures = useMemo(
    () => ({
      glow: glowTexture(),
      letter: letterTexture(),
      sparkle: sparkleTexture(),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(textures).forEach((texture) => texture.dispose()),
    [textures],
  );

  // Finishing a longer stretch earns a few more.
  const sparkleCount = Math.min(
    MAX_PARTICLES - DUST.length,
    MIN_SPARKLES + Math.round(energyLevel * (SPARKLES.length - MIN_SPARKLES)),
  );

  return (
    <>
      <Swarm
        motes={DUST}
        texture={textures.glow}
        color="#ffe2ad"
        isOn
        seconds={11}
        rise={0.9}
        isGlowing
      />
      {/* Never both at once: each fades out before it matters. */}
      <Swarm
        motes={LETTERS}
        texture={textures.letter}
        color="#ffe8c4"
        isOn={mood === "asleep"}
        seconds={4.5}
        rise={1.5}
      />
      <Swarm
        motes={SPARKLES.slice(0, sparkleCount)}
        texture={textures.sparkle}
        color="#ffdc85"
        isOn={mood === "happy"}
        seconds={2.4}
        rise={0.35}
        isTwinkling
      />
    </>
  );
}
