import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CubicBezierCurve3,
  DynamicDrawUsage,
  MathUtils,
  Vector3,
} from "three";
import type { CoatColors } from "@/components/cat/coats";

const STEPS = 22;
const SIDES = 12;
const RADIUS = 0.19;

/** A bendy tube with a rounded tip, reshaped in place on every frame. */
export function createTail({ fur, dark, belly }: CoatColors) {
  const geometry = new BufferGeometry();
  const count = (STEPS + 1) * (SIDES + 1);
  const attribute = (name: string) => {
    const created = new BufferAttribute(new Float32Array(count * 3), 3);
    created.setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, created);
    return created;
  };
  const points = attribute("position");
  const normals = attribute("normal");
  const colors = attribute("color");

  const color = new Color();
  const [base, stripe, tip] = [fur, dark, belly].map((hex) => new Color(hex));
  const index: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const along = i / STEPS;
    const band = MathUtils.smoothstep(Math.sin(along * 30), 0.2, 0.7);
    color
      .copy(base)
      .lerp(stripe, band * 0.9)
      .lerp(tip, MathUtils.smoothstep(along, 0.78, 0.84));
    for (let j = 0; j <= SIDES; j++) {
      const a = i * (SIDES + 1) + j;
      colors.setXYZ(a, color.r, color.g, color.b);
      const b = a + SIDES + 1;
      if (i < STEPS && j < SIDES) index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setIndex(index);

  const curve = new CubicBezierCurve3();
  const [centre, along, side, up, out] = Array.from(
    { length: 5 },
    () => new Vector3(),
  );

  function bend(p: number[]) {
    curve.v0.fromArray(p, 0);
    curve.v1.fromArray(p, 3);
    curve.v2.fromArray(p, 6);
    curve.v3.fromArray(p, 9);
    up.set(0, 1, 0.2).normalize();
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      curve.getPoint(t, centre);
      curve.getTangent(t, along);
      // Carrying `up` along the curve keeps the tube from twisting.
      side.crossVectors(along, up).normalize();
      up.crossVectors(side, along).normalize();
      // Rounds off the last few rings into a tip.
      const end = Math.max(0, (t - 0.88) / 0.12);
      const radius = RADIUS * Math.sqrt(Math.max(0, 1 - end * end));
      for (let j = 0; j <= SIDES; j++) {
        const angle = (j / SIDES) * Math.PI * 2;
        out
          .copy(side)
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(up, Math.sin(angle));
        const at = i * (SIDES + 1) + j;
        points.setXYZ(
          at,
          centre.x + out.x * radius,
          centre.y + out.y * radius,
          centre.z + out.z * radius,
        );
        out.addScaledVector(along, end * 1.5).normalize();
        normals.setXYZ(at, out.x, out.y, out.z);
      }
    }
    points.needsUpdate = true;
    normals.needsUpdate = true;
  }

  return { geometry, bend };
}
