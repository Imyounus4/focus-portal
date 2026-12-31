"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, type RefObject } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  PlaneGeometry,
  type Group,
} from "three";
import { cushionGeometry } from "./clay";
import type { HousePalette } from "./palette";
import { glowTexture, skyTexture } from "./textures";

type Triple = [number, number, number];

/** The floor, a little below the top of the cushion. */
export const FLOOR = -0.62;
const BACK = -3.1;

function Box({
  at,
  size,
  color,
  radius = 0.04,
  hasShadow = true,
}: {
  at: Triple;
  size: Triple;
  color: string;
  radius?: number;
  hasShadow?: boolean;
}) {
  return (
    <RoundedBox
      position={at}
      args={size}
      radius={Math.min(radius, Math.min(...size) / 2.1)}
      smoothness={2}
      castShadow={hasShadow}
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={0.85} />
    </RoundedBox>
  );
}

const BOOK_COLORS = ["#e8b04a", "#4f7f86", "#d5573f", "#f0dcc0", "#5a939a"];

/** Books of uneven height, standing on `at`. */
function Books({
  at,
  count,
  seed,
}: {
  at: Triple;
  count: number;
  seed: number;
}) {
  return Array.from({ length: count }, (_, i) => {
    const height = 0.62 + ((i * 7 + seed * 5) % 4) * 0.08;
    return (
      <Box
        key={i}
        at={[at[0] + i * 0.21, at[1] + height / 2, at[2]]}
        size={[0.18, height, 0.44]}
        color={BOOK_COLORS[(i + seed) % BOOK_COLORS.length]}
        radius={0.025}
        // Too small to notice, and there are many.
        hasShadow={false}
      />
    );
  });
}

function wallGeometry({ wallTop, wallBottom }: HousePalette) {
  const geometry = new PlaneGeometry(1, 1);
  const [top, bottom] = [new Color(wallTop), new Color(wallBottom)];
  geometry.setAttribute(
    "color",
    new BufferAttribute(
      new Float32Array([top, top, bottom, bottom].flatMap((c) => c.toArray())),
      3,
    ),
  );
  return geometry;
}

/** Four-sided beams from the window to the floor, fading as they fall. */
function rayGeometry() {
  const points: number[] = [];
  const colors: number[] = [];
  for (const [left, right, landLeft, landRight] of [
    [-2.75, -2.05, -0.9, 0.9],
    [-1.85, -1.5, 1.4, 2.3],
    [-1.3, -0.95, 2.8, 3.7],
  ]) {
    const corners = [
      [left, 4.6, BACK + 0.2, 1],
      [right, 4.6, BACK + 0.2, 1],
      [landRight, FLOOR, -0.6, 0],
      [landLeft, FLOOR, -0.6, 0],
    ];
    for (const i of [0, 2, 1, 0, 3, 2]) {
      const [x, y, z, strength] = corners[i];
      points.push(x, y, z);
      colors.push(1, 1, 1, strength);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(points), 3),
  );
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(colors), 4),
  );
  return geometry;
}

function Window({ palette }: { palette: HousePalette }) {
  const sky = useMemo(
    () =>
      skyTexture({
        top: palette.skyTop,
        bottom: palette.skyBottom,
        hills: palette.hills,
        sun: palette.sun,
        isNight: palette.isNight,
      }),
    [palette],
  );
  useEffect(() => () => sky.dispose(), [sky]);

  return (
    <group position={[-1.75, 3.05, BACK]}>
      <mesh position-z={0.03}>
        <planeGeometry args={[2.5, 2.7]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {[-1.32, 0, 1.32].map((x) => (
        <Box
          key={x}
          at={[x, 0, 0.1]}
          size={[x ? 0.18 : 0.09, 2.9, 0.18]}
          color={palette.wood}
        />
      ))}
      {[-1.42, 0.1, 1.42].map((y) => (
        <Box
          key={y}
          at={[0, y, 0.1]}
          size={[2.8, y === 0.1 ? 0.09 : 0.18, 0.18]}
          color={palette.wood}
        />
      ))}
      <Box at={[0, -1.55, 0.24]} size={[3.2, 0.16, 0.5]} color={palette.wood} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.5, 0.05, 0.28]}>
          {/* Soft folds. */}
          {[0, 1, 2].map((fold) => (
            <mesh
              key={fold}
              position={[side * (fold * 0.17 - 0.12), 0, (fold % 2) * 0.05]}
              castShadow
            >
              <capsuleGeometry args={[0.13, 2.8, 6, 14]} />
              <meshStandardMaterial color="#d98a5b" roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 1.66, 0.3]} rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.055, 3.7, 6, 12]} />
        <meshStandardMaterial color="#3a1c1b" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Plant() {
  return (
    <group position={[7.3, FLOOR, BACK + 0.9]}>
      <mesh position-y={0.6} castShadow>
        <cylinderGeometry args={[0.62, 0.46, 1.2, 28]} />
        <meshStandardMaterial color="#d98a5b" roughness={0.85} />
      </mesh>
      {[-0.62, -0.25, 0.12, 0.48].map((lean, i) => (
        <mesh
          key={lean}
          position={[lean * 1.1, 2.1 + (i % 2) * 0.3, (i % 2) * 0.2 - 0.1]}
          rotation-z={-lean * 0.8}
          scale={[0.3, 1.15, 0.12]}
          castShadow
        >
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#7fa35c" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Bookcase({ wood }: { wood: string }) {
  return (
    <group position={[-5.6, FLOOR, BACK + 0.35]}>
      <mesh position={[0, 2.3, -0.28]}>
        <planeGeometry args={[2.4, 4.6]} />
        <meshStandardMaterial color="#2f1719" roughness={0.9} />
      </mesh>
      {[-1.25, 1.25].map((x) => (
        <Box key={x} at={[x, 2.3, 0]} size={[0.14, 4.7, 0.64]} color={wood} />
      ))}
      {[0.1, 1.55, 3.05, 4.6].map((y, i) => (
        <group key={y}>
          <Box at={[0, y, 0]} size={[2.5, 0.12, 0.64]} color={wood} />
          {i < 3 && <Books at={[-0.95, y + 0.06, 0]} count={8 - i} seed={i} />}
        </group>
      ))}
    </group>
  );
}

function Door({ wood }: { wood: string }) {
  return (
    <group position={[4.75, FLOOR, BACK]}>
      <Box at={[0, 2.3, 0.05]} size={[2.2, 4.7, 0.16]} color={wood} />
      <Box at={[0, 2.25, 0.12]} size={[1.85, 4.45, 0.16]} color="#8c4b33" />
      {[1.25, 3.2].map((y) => (
        <Box
          key={y}
          at={[0, y, 0.18]}
          size={[1.3, 1.6, 0.1]}
          color="#7a3f2c"
          radius={0.05}
        />
      ))}
      <mesh position={[-0.76, 2.1, 0.3]}>
        <sphereGeometry args={[0.1, 18, 14]} />
        <meshStandardMaterial color="#ffd36b" roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Lamp({ glowRef }: { glowRef: RefObject<Group | null> }) {
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  return (
    <group position={[2.75, FLOOR, -1.5]}>
      <mesh position-y={0.06} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.12, 32]} />
        <meshStandardMaterial color="#3a1c1b" roughness={0.6} />
      </mesh>
      <mesh position-y={1.8} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 3.5, 12]} />
        <meshStandardMaterial color="#3a1c1b" roughness={0.6} />
      </mesh>
      <mesh position-y={3.65}>
        <cylinderGeometry args={[0.42, 0.78, 0.95, 40, 1, true]} />
        <meshStandardMaterial
          color="#ffdf9c"
          emissive="#ffb54d"
          emissiveIntensity={0.75}
          roughness={0.9}
          side={DoubleSide}
        />
      </mesh>
      {/* Brightness of everything in here follows the cat's rig. */}
      <group ref={glowRef} position-y={3.4}>
        <pointLight color="#ffb765" decay={1.7} />
        <sprite scale={7.5}>
          <spriteMaterial
            map={glow}
            color="#ffb765"
            blending={AdditiveBlending}
            depthWrite={false}
            transparent
          />
        </sprite>
      </group>
    </group>
  );
}

function Cushion() {
  const geometry = useMemo(() => cushionGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#eba06f"
          roughness={0.85}
          sheen={0.7}
          sheenRoughness={0.5}
          sheenColor="#ffd9b0"
        />
      </mesh>
      {/* Piping around the edge. */}
      <mesh
        position-y={-0.29}
        rotation-x={Math.PI / 2}
        scale={[2.46, 1.76, 1.6]}
      >
        <torusGeometry args={[1, 0.022, 10, 72]} />
        <meshStandardMaterial color="#9c3d3f" roughness={0.85} />
      </mesh>
    </group>
  );
}

/** The corner of the cat's house. Phones see the middle of it. */
export function Room({
  palette,
  glowRef,
}: {
  palette: HousePalette;
  glowRef: RefObject<Group | null>;
}) {
  const wall = useMemo(() => wallGeometry(palette), [palette]);
  const rays = useMemo(() => rayGeometry(), []);
  useEffect(() => () => wall.dispose(), [wall]);
  useEffect(() => () => rays.dispose(), [rays]);

  return (
    <>
      <mesh
        geometry={wall}
        position={[2, 3.4, BACK]}
        scale={[22, 8.1, 1]}
        receiveShadow
      >
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <mesh
        geometry={wall}
        position={[-7.4, 3.4, 2]}
        rotation-y={Math.PI / 2}
        scale={[10.2, 8.1, 1]}
      >
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <mesh position={[2, FLOOR, 1.5]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[22, 12]} />
        <meshStandardMaterial color={palette.floor} roughness={0.75} />
      </mesh>
      {[-1.5, 0.4, 2.3].map((z) => (
        <mesh
          key={z}
          position={[2, FLOOR + 0.004, z]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[22, 0.03]} />
          <meshBasicMaterial color="#2f1719" transparent opacity={0.3} />
        </mesh>
      ))}
      <Box
        at={[2, FLOOR + 0.16, BACK + 0.08]}
        size={[22, 0.32, 0.14]}
        color={palette.wood}
      />

      <Window palette={palette} />
      <Bookcase wood={palette.wood} />
      <Door wood={palette.wood} />
      <Plant />
      <Box
        at={[1.35, 3.1, BACK + 0.3]}
        size={[1.5, 0.1, 0.6]}
        color={palette.wood}
      />
      <Books at={[0.85, 3.15, BACK + 0.3]} count={4} seed={2} />

      <group position={[0.2, FLOOR, 0.15]} scale={[4, 1, 2.75]}>
        <mesh position-y={0.03} receiveShadow>
          <cylinderGeometry args={[1, 1, 0.06, 72]} />
          <meshStandardMaterial color="#c9563f" roughness={1} />
        </mesh>
        <mesh position-y={0.062} rotation-x={-Math.PI / 2} receiveShadow>
          <ringGeometry args={[0.86, 0.89, 72]} />
          <meshStandardMaterial color="#f0c48a" roughness={1} />
        </mesh>
      </group>

      <Lamp glowRef={glowRef} />
      <Cushion />

      <mesh geometry={rays}>
        <meshBasicMaterial
          color={palette.ray}
          vertexColors
          transparent
          opacity={palette.isNight ? 0.1 : 0.2}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </>
  );
}
