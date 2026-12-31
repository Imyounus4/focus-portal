import {
  BufferAttribute,
  Color,
  IcosahedronGeometry,
  LatheGeometry,
  MathUtils,
  MeshPhysicalMaterial,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CoatColors } from "@/components/cat/coats";

const { smoothstep } = MathUtils;

type Shape = (direction: Vector3) => Vector3;
type Paint = (direction: Vector3, color: Color) => void;

/** An even ball of points, so shapes have no seam or pinched ends. */
function ball(detail: number): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const merged = mergeVertices(geometry);
  geometry.dispose();
  return merged;
}

function forEachPoint(
  points: BufferAttribute,
  visit: (direction: Vector3, index: number) => void,
) {
  const direction = new Vector3();
  for (let i = 0; i < points.count; i++) {
    visit(direction.fromBufferAttribute(points, i).normalize(), i);
  }
}

/** Presses a ball of clay into shape, and optionally paints it. */
export function mould(detail: number, shape: Shape, paint?: Paint) {
  const geometry = ball(detail);
  const points = geometry.getAttribute("position") as BufferAttribute;
  if (paint) {
    const colors = new Float32Array(points.count * 3);
    const color = new Color();
    forEachPoint(points, (direction, i) => {
      paint(direction, color);
      color.toArray(colors, i * 3);
    });
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
  }
  forEachPoint(points, (direction, i) => {
    points.setXYZ(i, ...shape(direction).toArray());
  });
  geometry.computeVertexNormals();
  return geometry;
}

/** Soft and matt, with a faint fuzzy edge like felt. */
export function plush(
  color: string,
  { roughness = 0.8, sheen = 0.6, painted = false } = {},
) {
  return new MeshPhysicalMaterial({
    color: painted ? "#ffffff" : color,
    vertexColors: painted,
    roughness,
    sheen,
    sheenRoughness: 0.55,
    sheenColor: new Color(color).lerp(new Color("#ffe2b8"), 0.6),
  });
}

/** 1 inside an ellipse on the surface, fading to 0 at its edge. */
const spot = (x: number, y: number, width: number, height: number) =>
  1 - smoothstep(Math.hypot(x / width, y / height), 0.82, 1.08);

/** Sitting: a pear. Standing on the ground, 2.1 tall. */
function pear(d: Vector3): Vector3 {
  const width = MathUtils.lerp(0.96, 0.58, smoothstep(d.y, -0.7, 0.95));
  return new Vector3(
    d.x * width,
    Math.max(d.y, -0.93 + (d.y + 1) * 0.1) * 1.05,
    d.z * width * 0.92,
  );
}

/** Lying down: a loaf, still standing on its tail end. The rig tips it over. */
function loaf(d: Vector3): Vector3 {
  const width = MathUtils.lerp(1.06, 0.86, smoothstep(d.y, -0.2, 1));
  // The underside is flatter.
  const depth = d.z > 0 ? 0.74 : 0.9;
  return new Vector3(d.x * width * 1.08, d.y * 1.62, d.z * depth * width);
}

export function bodyGeometry(coat: CoatColors) {
  const [fur, dark, belly] = [coat.fur, coat.dark, coat.belly].map(
    (hex) => new Color(hex),
  );
  const patches = coat.patches?.map((hex) => new Color(hex));
  const geometry = mould(20, pear, (d, color) => {
    color.copy(fur);
    if (patches) {
      color.lerp(patches[1], d.x > 0 ? spot(d.y - 0.1, d.z, 0.62, 0.7) : 0);
      color.lerp(
        patches[0],
        d.x < 0 ? spot(d.y + 0.3, d.z + 0.5, 0.5, 0.5) : 0,
      );
    } else {
      const band = smoothstep(Math.sin(d.y * 10 + 0.6), 0.45, 0.85);
      // Stripes run across the back and fade out towards the chest.
      color.lerp(dark, band * smoothstep(0.45 - d.z, 0, 0.35) * 0.9);
    }
    if (d.z > 0) color.lerp(belly, spot(d.x, d.y - 0.05, 0.5, 0.86));
  });

  const lying = mould(20, loaf);
  geometry.morphAttributes.position = [lying.getAttribute("position")];
  geometry.morphAttributes.normal = [lying.getAttribute("normal")];
  return geometry;
}

export function headGeometry(coat: CoatColors) {
  const [fur, dark, belly] = [coat.fur, coat.dark, coat.belly].map(
    (hex) => new Color(hex),
  );
  const patches = coat.patches?.map((hex) => new Color(hex));
  const blush = new Color("#f08c96");
  return mould(
    24,
    (d) => {
      const cheek = 1 + 0.08 * Math.exp(-(((d.y + 0.25) / 0.42) ** 2));
      return new Vector3(d.x * 0.95 * cheek, d.y * 0.77, d.z * 0.78);
    },
    (d, color) => {
      color.copy(fur);
      if (patches) {
        color.lerp(patches[1], spot(d.x - 0.62, d.y - 0.5, 0.52, 0.62));
        color.lerp(patches[0], spot(d.x + 0.66, d.y - 0.5, 0.5, 0.52));
      } else {
        // Three marks on the forehead, and two on each cheek.
        const forehead =
          smoothstep(Math.cos(d.x * 19), 0.35, 0.8) *
          smoothstep(0.36 - Math.abs(d.x), 0, 0.06) *
          smoothstep(d.y - Math.abs(d.x) * 0.25, 0.42, 0.52);
        const cheeks =
          smoothstep(Math.sin(d.y * 15 + 1.4), 0.4, 0.85) *
          smoothstep(Math.abs(d.x), 0.86, 0.93) *
          smoothstep(0.4 - Math.abs(d.y), 0, 0.1);
        color.lerp(dark, Math.max(forehead, cheeks) * 0.9);
      }
      if (d.z <= 0) return;
      color.lerp(belly, spot(d.x, d.y + 0.42, 0.42, 0.36));
      color.lerp(
        blush,
        spot(Math.abs(d.x) - 0.7, d.y + 0.26, 0.17, 0.13) * 0.5,
      );
    },
  );
}

/** A back leg, with stripes on its outside. */
export function haunchGeometry({ fur, dark, patches }: CoatColors) {
  const [base, stripe] = [new Color(fur), new Color(dark)];
  return mould(
    9,
    (d) => d.clone(),
    (d, color) => {
      const band = smoothstep(Math.sin(d.y * 9 + d.z * 2.5), 0.5, 0.88);
      const outside = smoothstep(Math.abs(d.x), 0.35, 0.6);
      color.copy(base).lerp(stripe, patches ? 0 : band * outside * 0.85);
    },
  );
}

/** A rounded cone, standing on its base. */
export function earGeometry() {
  const profile = [
    [0.36, -0.12],
    [0.35, 0.02],
    [0.3, 0.2],
    [0.22, 0.38],
    [0.14, 0.51],
    [0.07, 0.57],
    [0, 0.585],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(profile, 32);
}

/** A squashy cushion with a hollow where the cat sits. Its top is near 0. */
export function cushionGeometry() {
  return mould(14, (d) => {
    const edge = Math.hypot(d.x, d.z);
    const puff = Math.sign(d.y) * Math.abs(d.y) ** 0.55 * 0.36;
    const hollow = d.y > 0 ? 0.1 * (1 - smoothstep(edge, 0.25, 0.85)) : 0;
    const round = edge === 0 ? 0 : edge ** 0.8 / edge;
    return new Vector3(
      d.x * round * 2.45,
      puff - hollow - 0.27,
      d.z * round * 1.75,
    );
  });
}
