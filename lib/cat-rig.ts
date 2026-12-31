import type { CatMood } from "./cat-mood";

/**
 * The cat's skeleton, as plain maths with no drawing. A mood is a set of target
 * values. Every value moves on its own spring, so changing mood part-way
 * through a movement blends from wherever the cat is. Idle movements such as
 * breathing never restart: a mood only changes how strong they are.
 */
export type CatInputs = {
  mood: CatMood;
  isTimerRunning: boolean;
  /** Progress through the session, from 0 to 1. */
  energyLevel: number;
};

type Channels = {
  /** 0 is sitting up, 1 is curled up asleep. */
  curl: number;
  headX: number;
  headY: number;
  headTilt: number;
  /** Degrees outwards. Negative is perked up. */
  ear: number;
  eyesOpen: number;
  squint: number;
  frown: number;
  brow: number;
  tear: number;
  /** 0 rests on the floor, 1 curls upwards. */
  tailUp: number;
  play: number;
  /** Strength of each idle movement. */
  breath: number;
  sway: number;
  nod: number;
  bounce: number;
};

const SITTING: Channels = {
  curl: 0,
  headX: 0,
  headY: -122,
  headTilt: 0,
  ear: 0,
  eyesOpen: 1,
  squint: 0,
  frown: 0,
  brow: 0,
  tear: 0,
  tailUp: 1,
  play: 0,
  breath: 0.7,
  sway: 0.6,
  nod: 0,
  bounce: 0,
};

const MOODS: Record<CatMood, Channels> = {
  asleep: {
    ...SITTING,
    curl: 1,
    headX: -52,
    headY: -36,
    headTilt: -7,
    ear: 8,
    eyesOpen: 0,
    tailUp: 0,
    breath: 1.5,
    sway: 0.5,
  },
  working: { ...SITTING, headY: -126, ear: -6, nod: 1, sway: 0.15 },
  play: { ...SITTING, headTilt: 5, squint: 1, eyesOpen: 0, play: 1, sway: 1.4 },
  awake: SITTING,
  happy: { ...SITTING, squint: 1, eyesOpen: 0, ear: -3, sway: 1.2, bounce: 1 },
  worried: { ...SITTING, frown: 1, brow: 1, tailUp: 0, ear: 10, sway: 0.4 },
  sad: {
    ...SITTING,
    headY: -112,
    ear: 26,
    frown: 1,
    brow: 1,
    tear: 1,
    tailUp: 0,
    breath: 1,
    sway: 0.15,
  },
};

const CHANNEL_NAMES = Object.keys(SITTING) as (keyof Channels)[];
/** Faces change faster than bodies. */
const QUICK = new Set<keyof Channels>([
  "ear",
  "eyesOpen",
  "squint",
  "frown",
  "brow",
  "tear",
]);

const TAIL_DOWN = [36, -12, 72, 0, 92, -10, 96, -20];
const TAIL_UP = [36, -14, 84, -6, 92, -44, 72, -74];
const TAIL_CURLED = [92, -26, 88, -4, 44, -4, 4, -11];

// Both outlines have the same points in the same order, so they can be mixed.
const BODY_SITTING = [
  -47, -30, -54, -72, -30, -104, 0, -104, 30, -104, 54, -72, 47, -30, 46, 1, 28,
  2, 0, 2, -28, 2, -46, 1, -47, -30,
];
const BODY_CURLED = [
  -84, -34, -84, -84, -30, -106, 20, -102, 76, -97, 108, -62, 104, -28, 101, -4,
  66, 0, 6, 0, -56, 0, -84, -4, -84, -34,
];

export type CatFrame = Channels & {
  body: string;
  tail: string;
  tailTip: string;
  y: number;
  breathScale: number;
  /** -1 to 1, for the paw and the yarn. */
  bat: number;
  /** Lamp brightness. The cat's lit edge follows it too. */
  lamp: number;
};

const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const mixAll = (a: number[], b: number[], amount: number) =>
  a.map((value, i) => mix(value, b[i], amount));
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** "M x y C …" from a flat list of numbers. */
function curve(points: number[]): string {
  const [x, y, ...rest] = points.map((point) => point.toFixed(2));
  return `M${x} ${y}C${rest.join(" ")}`;
}

/** Eyes shut for a moment every few seconds. Returns 0 to 1. */
function blink(seconds: number, every: number, length: number): number {
  const position = seconds % every;
  return position < length ? Math.sin((position / length) * Math.PI) : 0;
}

export function createCatRig(initial: CatInputs) {
  let inputs = initial;
  let seconds = 0;
  let breathPhase = 0;
  const value = { ...MOODS[initial.mood] };
  const speed = Object.fromEntries(
    CHANNEL_NAMES.map((name) => [name, 0]),
  ) as Channels;

  function moveChannels(dt: number) {
    const target = MOODS[inputs.mood];
    for (const name of CHANNEL_NAMES) {
      // A little under critical damping, for a soft overshoot.
      const stiffness = QUICK.has(name) ? 170 : 85;
      const damping = QUICK.has(name) ? 24 : 15;
      speed[name] +=
        ((target[name] - value[name]) * stiffness - speed[name] * damping) * dt;
      value[name] += speed[name] * dt;
    }
  }

  /** Moves time on and returns where everything should be. */
  function step(elapsed: number): CatFrame {
    // Long gaps, such as a hidden tab, would make the springs explode.
    const dt = Math.min(elapsed, 1 / 30);
    const energy = clamp(inputs.energyLevel);
    seconds += dt;
    // Sleep gets deeper and slower as the session goes on.
    const breathSeconds = mix(3, mix(4.2, 5.6, energy), clamp(value.curl));
    breathPhase += (dt / breathSeconds) * Math.PI * 2;
    moveChannels(dt);

    const liveliness = inputs.isTimerRunning ? 1 : 0.7;
    const curl = clamp(value.curl);
    const sway = Math.sin(seconds * 1.9) * value.sway * liveliness;
    const hop =
      Math.abs(Math.sin(seconds * 4.2)) * value.bounce * mix(7, 12, energy);

    const tail = mixAll(
      mixAll(TAIL_DOWN, TAIL_UP, value.tailUp),
      TAIL_CURLED,
      curl,
    );
    // The tip moves most.
    tail[4] += sway * 4;
    tail[6] += sway * mix(9, 5, curl);
    tail[7] += sway * mix(3, -4, curl);
    const [tipX, tipY] = tail.slice(6);

    const lid = value.eyesOpen * (1 - blink(seconds, 4.3, 0.18));
    // Now and then a sleepy eye opens part-way.
    const drowsy = curl * blink(seconds + 3, 9, 1.4) * 0.35;

    return {
      ...value,
      curl,
      eyesOpen: clamp(lid + drowsy),
      headX: value.headX,
      headY:
        value.headY +
        Math.sin(breathPhase) * value.breath +
        Math.sin(seconds * 1.7) * value.nod * 2.4 * liveliness,
      headTilt:
        value.headTilt +
        Math.sin(seconds * 0.9) * value.nod * 1.6 +
        Math.sin(seconds * 5) * value.play * 3,
      body: `${curve(mixAll(BODY_SITTING, BODY_CURLED, curl))}Z`,
      tail: curve(tail),
      tailTip: `M${(tipX + 9).toFixed(2)} ${(tipY + 1.5).toFixed(2)}L${tipX.toFixed(2)} ${tipY.toFixed(2)}`,
      y: -hop,
      breathScale: 1 + Math.sin(breathPhase) * 0.02 * value.breath,
      bat: Math.sin(seconds * 5) * value.play,
      lamp:
        0.92 +
        Math.sin(seconds * 2.3) * 0.04 +
        Math.sin(seconds * 7.1) * 0.025 +
        (inputs.isTimerRunning ? 0.03 : -0.04),
    };
  }

  return {
    step,
    setInputs(next: CatInputs) {
      inputs = next;
    },
  };
}
