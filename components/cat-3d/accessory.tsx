import { useMemo } from "react";
import { DoubleSide, ExtrudeGeometry, Shape } from "three";
import type { CatAccessory } from "@/types/database";

/** The collar sits level around the neck, just under the head. */
const NECK: [number, number, number] = [0, -0.66, 0];

function crownGeometry() {
  const shape = new Shape();
  shape.moveTo(-0.36, 0);
  for (const [x, y] of [
    [-0.42, 0.44],
    [-0.18, 0.24],
    [0, 0.54],
    [0.18, 0.24],
    [0.42, 0.44],
    [0.36, 0],
  ]) {
    shape.lineTo(x, y);
  }
  return new ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 4,
  });
}

function Crown() {
  const geometry = useMemo(() => crownGeometry(), []);
  return (
    <group position={[0, 0.66, 0.06]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial
          color="#ffc94a"
          roughness={0.35}
          metalness={0.35}
        />
      </mesh>
      <mesh position={[0, 0.17, 0.17]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshStandardMaterial color="#e5567d" roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Worn on the head group, so it follows every nod. */
export function Accessory3D({ kind }: { kind: CatAccessory }) {
  switch (kind) {
    case "none":
      return null;
    case "bell":
      return (
        <group position={NECK}>
          <mesh rotation-x={Math.PI / 2} castShadow>
            <torusGeometry args={[0.55, 0.075, 12, 48]} />
            <meshStandardMaterial color="#3f8f96" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.14, 0.6]} castShadow>
            <sphereGeometry args={[0.15, 24, 18]} />
            <meshStandardMaterial
              color="#ffd36b"
              roughness={0.32}
              metalness={0.4}
            />
          </mesh>
          <mesh position={[0, -0.18, 0.735]} scale={[1, 0.28, 0.3]}>
            <sphereGeometry args={[0.08, 16, 10]} />
            <meshStandardMaterial color="#8a5a12" roughness={0.8} />
          </mesh>
        </group>
      );
    case "bow":
      return (
        <group position={[0.52, 0.66, 0.34]} rotation={[-0.2, 0.3, -0.42]}>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position-x={side * 0.24}
              rotation-z={side * 0.25}
              scale={[0.24, 0.19, 0.11]}
              castShadow
            >
              <sphereGeometry args={[1, 24, 18]} />
              <meshStandardMaterial color="#e5567d" roughness={0.75} />
            </mesh>
          ))}
          <mesh position-z={0.05}>
            <sphereGeometry args={[0.1, 20, 14]} />
            <meshStandardMaterial color="#ffc2d3" roughness={0.75} />
          </mesh>
        </group>
      );
    case "scarf":
      return (
        <group position={NECK}>
          <mesh rotation-x={Math.PI / 2} scale={[1, 1, 1.15]} castShadow>
            <torusGeometry args={[0.55, 0.16, 16, 48]} />
            <meshStandardMaterial color="#c8413a" roughness={0.95} />
          </mesh>
          <mesh
            position={[0.3, -0.36, 0.64]}
            rotation={[-0.18, 0.2, 0.14]}
            castShadow
          >
            <capsuleGeometry args={[0.13, 0.38, 8, 16]} />
            <meshStandardMaterial color="#a8302b" roughness={0.95} />
          </mesh>
          <mesh
            position={[0.33, -0.52, 0.67]}
            rotation={[Math.PI / 2 - 0.18, 0.14, 0]}
          >
            <torusGeometry args={[0.13, 0.025, 8, 24]} />
            <meshStandardMaterial color="#ffd9a8" roughness={0.95} />
          </mesh>
        </group>
      );
    case "glasses":
      return (
        <group position={[0, 0.02, 0.84]}>
          {[-1, 1].map((side) => (
            <group key={side} position-x={side * 0.36} rotation-y={side * 0.18}>
              <mesh castShadow>
                <torusGeometry args={[0.27, 0.03, 10, 40]} />
                <meshStandardMaterial color="#6b3a1e" roughness={0.5} />
              </mesh>
              <mesh>
                <circleGeometry args={[0.26, 32]} />
                <meshStandardMaterial
                  color="#ffffff"
                  transparent
                  opacity={0.12}
                  roughness={0.1}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
          <mesh rotation-z={Math.PI / 2}>
            <capsuleGeometry args={[0.028, 0.14, 6, 10]} />
            <meshStandardMaterial color="#6b3a1e" roughness={0.5} />
          </mesh>
        </group>
      );
    case "crown":
      return <Crown />;
  }
}
