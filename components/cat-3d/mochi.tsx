"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  Matrix4,
  type Group,
  type Mesh,
} from "three";
import { COAT_COLORS } from "@/components/cat/coats";
import { useCatStateMachine } from "@/hooks/use-cat-state-machine";
import { clamp, mix, type CatFrame, type CatInputs } from "@/lib/cat-rig";
import type { CatLook } from "@/lib/cats";
import { Accessory3D } from "./accessory";
import {
  bodyGeometry,
  earGeometry,
  haunchGeometry,
  headGeometry,
  plush,
} from "./clay";
import { createTail } from "./tail";

const SIDES = [-1, 1] as const;
const UPRIGHT = new Quaternion();
/** Lying on its belly with its head to the left. */
const LYING = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(
    new Vector3(0, 0, 1),
    new Vector3(-1, 0, 0),
    new Vector3(0, -1, 0),
  ),
);

/** Tucks the tops of the front legs into the chest. */
const LEG_LEAN = -0.36;

/** Where a limb goes: sitting, then curled up. */
type Limb = {
  sit: number[];
  curl: number[];
  size: number[];
  curlSize: number[];
};
const LIMBS: Record<string, Limb> = {
  haunchLeft: {
    sit: [-0.66, 0.46, 0.18],
    curl: [0.6, 0.6, -0.3],
    size: [0.42, 0.48, 0.6],
    curlSize: [0.3, 0.3, 0.3],
  },
  haunchRight: {
    sit: [0.66, 0.46, 0.18],
    curl: [1.0, 0.6, 0.5],
    size: [0.42, 0.48, 0.6],
    curlSize: [0.62, 0.58, 0.52],
  },
  hindPawLeft: {
    sit: [-0.74, 0.14, 0.72],
    curl: [0.6, 0.5, -0.2],
    size: [0.23, 0.16, 0.32],
    curlSize: [0.1, 0.1, 0.1],
  },
  hindPawRight: {
    sit: [0.74, 0.14, 0.72],
    curl: [0.6, 0.15, 0.98],
    size: [0.23, 0.16, 0.32],
    curlSize: [0.34, 0.16, 0.22],
  },
  legLeft: {
    sit: [-0.29, 0.62, 0.6],
    curl: [-0.8, 0.55, 0.3],
    size: [1, 1, 1],
    curlSize: [0.4, 0.4, 0.4],
  },
  legRight: {
    sit: [0.29, 0.62, 0.6],
    curl: [-0.6, 0.55, 0.3],
    size: [1, 1, 1],
    curlSize: [0.4, 0.4, 0.4],
  },
  pawLeft: {
    sit: [-0.31, 0.15, 0.86],
    curl: [-1.72, 0.14, 1.12],
    size: [0.24, 0.17, 0.3],
    curlSize: [0.27, 0.16, 0.3],
  },
  pawRight: {
    sit: [0.31, 0.15, 0.86],
    curl: [-0.68, 0.14, 1.2],
    size: [0.24, 0.17, 0.3],
    curlSize: [0.3, 0.16, 0.27],
  },
};

type Parts = Record<string, Group | Mesh | undefined>;

/** The moving parts, by name. */
function findParts(root: Group): Parts {
  const parts: Parts = {};
  root.traverse((object) => {
    if (object.name) parts[object.name] = object as Group | Mesh;
  });
  return parts;
}

function place(part: Group | Mesh | undefined, limb: Limb, curl: number) {
  if (!part) return;
  const at = (from: number[], to: number[], i: number) =>
    mix(from[i], to[i], curl);
  part.position.set(
    at(limb.sit, limb.curl, 0),
    at(limb.sit, limb.curl, 1),
    at(limb.sit, limb.curl, 2),
  );
  part.scale.set(
    at(limb.size, limb.curlSize, 0),
    at(limb.size, limb.curlSize, 1),
    at(limb.size, limb.curlSize, 2),
  );
}

/** Grows a part from nothing. Fully shrunk parts aren't drawn. */
function grow(part: Group | Mesh | undefined, amount: number) {
  if (!part) return;
  part.visible = amount > 0.02;
  part.scale.setScalar(Math.max(0.001, clamp(amount)));
}

function pose(parts: Parts, frame: CatFrame) {
  const { root, torso, body, head, yarn } = parts;
  const { curl } = frame;
  if (root) {
    root.position.y = frame.hop;
    const wide = 1 + (1 - frame.squash) * 0.6;
    root.scale.set(wide, frame.squash, wide);
  }
  if (torso) {
    torso.position.set(mix(0, 0.28, curl), mix(1.02, 0.72, curl), 0);
    torso.quaternion.slerpQuaternions(UPRIGHT, LYING, curl);
    const breath = frame.breathScale;
    torso.scale.set(breath, mix(1, breath, curl * 0.3), breath);
  }
  const influences = (body as Mesh | undefined)?.morphTargetInfluences;
  if (influences) influences[0] = curl;

  for (const [name, limb] of Object.entries(LIMBS)) {
    place(parts[name], limb, curl);
  }
  if (parts.legLeft) parts.legLeft.rotation.x = LEG_LEAN;
  // Batting the yarn.
  const lift = frame.play * 0.3 + Math.max(0, frame.bat) * 0.26;
  if (parts.pawRight) {
    parts.pawRight.position.y += lift;
    parts.pawRight.position.x += frame.play * 0.22;
    parts.pawRight.position.z += frame.play * 0.18;
  }
  if (parts.legRight) {
    parts.legRight.rotation.set(LEG_LEAN - frame.play * 0.5 - lift * 0.4, 0, 0);
  }
  grow(yarn, frame.play);
  if (yarn) {
    yarn.position.x = 1.2 + frame.bat * 0.16;
    yarn.rotation.z = -frame.bat * 0.7;
  }

  if (head) {
    head.position.set(frame.headX, frame.headY, frame.headZ);
    head.rotation.set(frame.headPitch, 0, frame.headTilt);
  }
  const isShut = 1 - clamp(frame.eyesOpen * 5);
  for (const side of SIDES) {
    const ear = parts[`ear${side}`];
    if (ear) ear.rotation.z = -side * (0.3 + frame.ear);
    const lid = parts[`lid${side}`];
    if (lid) {
      // From tucked away behind the eye to covering all of it.
      lid.rotation.x = mix(1.62, -0.75, frame.eyesOpen);
      lid.rotation.z = side * -0.32 * frame.brow;
    }
    // Closed eyes sit flatter in the face.
    const socket = parts[`socket${side}`];
    if (socket) socket.scale.z = mix(0.172, 0.12, isShut);
    for (const name of [`eye${side}`, `pupil${side}`, `glint${side}`]) {
      const eye = parts[name];
      if (eye) eye.visible = isShut < 0.98;
    }
    grow(parts[`shut${side}`], isShut * (1 - frame.squint));
    grow(parts[`squint${side}`], isShut * frame.squint);
    const brow = parts[`brow${side}`];
    grow(brow, frame.brow);
  }
  grow(parts.tear, frame.tear);
  grow(parts.smile, 1 - frame.frown * 2);
  grow(parts.frown, frame.frown * 2 - 1);
}

/** A curved line, like a closed eye. Opens upwards unless `isArch`. */
function LineArc({
  material,
  radius,
  width = 0.024,
  sweep = Math.PI * 0.8,
  isArch = false,
}: {
  material: MeshBasicMaterial;
  radius: number;
  width?: number;
  sweep?: number;
  isArch?: boolean;
}) {
  const start = (isArch ? Math.PI / 2 : -Math.PI / 2) - sweep / 2;
  return (
    <group rotation-z={start}>
      <mesh material={material}>
        <torusGeometry args={[radius, width, 8, 24, sweep]} />
      </mesh>
      {[0, sweep].map((angle) => (
        <mesh
          key={angle}
          material={material}
          position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]}
        >
          <sphereGeometry args={[width, 8, 8]} />
        </mesh>
      ))}
    </group>
  );
}

type MochiProps = CatInputs & {
  look: CatLook;
  /** Lets the room's lamp flicker in step. */
  onLamp: (brightness: number) => void;
};

/** The cat, modelled from soft shapes. Stands on (0, 0, 0). */
export function Mochi({ look, onLamp, ...inputs }: MochiProps) {
  const coat = COAT_COLORS[look.coat];
  const rootRef = useRef<Group>(null);
  const parts = useRef<Parts | null>(null);

  const model = useMemo(
    () => ({
      body: bodyGeometry(coat),
      head: headGeometry(coat),
      ear: earGeometry(),
      haunch: haunchGeometry(coat),
      tail: createTail(coat),
      painted: plush(coat.fur, { painted: true }),
      fur: plush(coat.fur),
      paw: plush(coat.belly),
      pink: plush("#f7b0a4", { roughness: 0.85 }),
      line: new MeshBasicMaterial({ color: coat.line }),
    }),
    [coat],
  );
  useEffect(
    () => () => {
      const { tail, ...rest } = model;
      tail.geometry.dispose();
      Object.values(rest).forEach((item) => item.dispose());
    },
    [model],
  );

  useCatStateMachine({
    ...inputs,
    onFrame(frame) {
      if (!rootRef.current) return;
      parts.current ??= findParts(rootRef.current);
      pose(parts.current, frame);
      model.tail.bend(frame.tail);
      onLamp(frame.lamp);
    },
  });

  // Calico cats have white legs; the patches are only on the body.
  const limb = (name: string, material = model.fur) => (
    <mesh name={name} material={material} castShadow receiveShadow>
      {name.startsWith("leg") ? (
        <capsuleGeometry args={[0.2, 0.72, 8, 20]} />
      ) : (
        <sphereGeometry args={[1, 28, 20]} />
      )}
    </mesh>
  );

  const haunch = (name: string) => (
    <mesh
      name={name}
      geometry={model.haunch}
      material={model.painted}
      castShadow
      receiveShadow
    />
  );

  return (
    <group ref={rootRef} name="root">
      <group name="torso">
        <mesh
          name="body"
          // Passed on creation, or three.js misses the lying-down shape.
          args={[model.body, model.painted]}
          castShadow
          receiveShadow
        />
      </group>
      <mesh
        geometry={model.tail.geometry}
        material={model.painted}
        castShadow
        receiveShadow
        // Its bounds change every frame.
        frustumCulled={false}
      />
      {haunch("haunchLeft")}
      {haunch("haunchRight")}
      {limb("hindPawLeft", model.paw)}
      {limb("hindPawRight", model.paw)}
      {limb("legLeft")}
      {limb("legRight")}
      {limb("pawLeft", model.paw)}
      {limb("pawRight", model.paw)}

      <group name="yarn" position={[1.2, 0.36, 1.25]}>
        <mesh castShadow>
          <sphereGeometry args={[0.34, 28, 20]} />
          <meshStandardMaterial color="#e5567d" roughness={0.9} />
        </mesh>
        {[0, 0.7, 1.5, 2.3].map((turn) => (
          <mesh key={turn} rotation={[turn, turn * 1.7, 0]}>
            <torusGeometry args={[0.335, 0.022, 6, 40]} />
            <meshStandardMaterial color="#ff9db8" roughness={0.9} />
          </mesh>
        ))}
      </group>

      <group name="head">
        <mesh
          geometry={model.head}
          material={model.painted}
          castShadow
          receiveShadow
        />
        {SIDES.map((side) => (
          <group key={side}>
            <group name={`ear${side}`} position={[side * 0.53, 0.5, -0.04]}>
              <mesh
                geometry={model.ear}
                material={coat.patches ? undefined : model.fur}
                scale={[1, 1, 0.6]}
                castShadow
              >
                {coat.patches && (
                  <meshStandardMaterial
                    color={coat.patches[side < 0 ? 0 : 1]}
                    roughness={0.8}
                  />
                )}
              </mesh>
              <mesh
                geometry={model.ear}
                material={model.pink}
                position={[0, 0.02, 0.11]}
                scale={[0.64, 0.74, 0.4]}
              />
            </group>

            <group
              position={[side * 0.37, 0.03, 0.6]}
              rotation={[-0.03, side * 0.3, 0]}
            >
              <mesh name={`eye${side}`} scale={[0.185, 0.225, 0.14]}>
                <sphereGeometry args={[1, 28, 20]} />
                <meshStandardMaterial color={coat.eye} roughness={0.25} />
              </mesh>
              <mesh
                name={`pupil${side}`}
                position={[side * -0.02, -0.01, 0.075]}
                scale={[0.118, 0.165, 0.08]}
              >
                <sphereGeometry args={[1, 24, 18]} />
                <meshStandardMaterial color="#191320" roughness={0.15} />
              </mesh>
              <mesh name={`glint${side}`} position={[-0.045, 0.075, 0.145]}>
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              {/* A half shell that rolls down over the eye. */}
              <group name={`socket${side}`} scale={[0.198, 0.238, 0.172]}>
                <mesh name={`lid${side}`} material={model.fur}>
                  <sphereGeometry
                    args={[1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]}
                  />
                </mesh>
              </group>
              <group name={`shut${side}`} position={[0, 0.03, 0.145]}>
                <LineArc material={model.line} radius={0.13} />
              </group>
              <group name={`squint${side}`} position={[0, -0.07, 0.145]}>
                <LineArc material={model.line} radius={0.13} isArch />
              </group>
            </group>
            <group
              name={`brow${side}`}
              position={[side * 0.37, 0.36, 0.69]}
              rotation-z={side * -0.42}
            >
              <mesh rotation-z={Math.PI / 2} material={model.line}>
                <capsuleGeometry args={[0.024, 0.2, 6, 10]} />
              </mesh>
            </group>

            <mesh
              position={[side * 0.13, -0.24, 0.7]}
              scale={[0.18, 0.14, 0.12]}
              material={model.paw}
            >
              <sphereGeometry args={[1, 24, 18]} />
            </mesh>
            {[0, 1].map((row) => (
              <mesh
                key={row}
                position={[side * 0.86, -0.13 - row * 0.12, 0.56]}
                rotation={[
                  0,
                  side * 0.25,
                  Math.PI / 2 + side * (0.12 - row * 0.22),
                ]}
              >
                <capsuleGeometry args={[0.011, 0.56, 4, 6]} />
                <meshBasicMaterial color={coat.whisker} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, -0.12, 0.81]} scale={[0.085, 0.056, 0.05]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color="#e5798a" roughness={0.45} />
        </mesh>
        <group name="smile" position={[0, -0.24, 0.825]}>
          {SIDES.map((side) => (
            <group key={side} position-x={side * 0.078}>
              <LineArc material={model.line} radius={0.078} width={0.017} />
            </group>
          ))}
        </group>
        <group name="frown" position={[0, -0.36, 0.83]}>
          <LineArc material={model.line} radius={0.1} width={0.017} isArch />
        </group>
        <group name="tear" position={[0.5, -0.26, 0.74]}>
          <mesh scale={[0.065, 0.1, 0.05]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial
              color="#8fd0f5"
              roughness={0.08}
              emissive="#3f86b8"
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
        <Accessory3D kind={look.accessory} />
      </group>
    </group>
  );
}
