import type { CatMood } from "./cat-mood";

/**
 * The cat's skeleton, as plain maths with no drawing. A mood is a set of target
 * values. Every value moves on its own spring, so changing mood part-way
 * through a movement blends from wherever the cat is. Idle movements such as
 * breathing never restart: a mood only changes how strong they are.
 *
 * Lengths are in scene units (the cat is about 3.5 tall), angles in radians.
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
  headZ: number;
  /** Positive looks down. */
  headPitch: number;
  /** Positive leans to the cat's right. */
  headTilt: number;
  /** Outwards droop. Negative is perked up. */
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
  headY: 2.42,
  headZ: 0.22,
  headPitch: 0,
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
    headX: -1.2,
    headY: 0.84,
    headZ: 0.72,
    headPitch: 0.12,
    headTilt: 0.14,
    ear: 0.14,
    eyesOpen: 0,
    tailUp: 0,
    breath: 1.6,
    sway: 0.5,
  },
  working: {
    ...SITTING,
    headY: 2.5,
    headPitch: -0.04,
    ear: -0.1,
    nod: 1,
    sway: 0.15,
  },
  play: {
    ...SITTING,
    headPitch: 0.1,
    headTilt: -0.1,
    squint: 1,
    eyesOpen: 0,
    play: 1,
    sway: 1.4,
  },
  awake: SITTING,
  happy: {
    ...SITTING,
    headPitch: -0.08,
    squint: 1,
    eyesOpen: 0,
    ear: -0.05,
    sway: 1.2,
    bounce: 1,
  },
  worried: {
    ...SITTING,
    frown: 1,
    brow: 1,
    tailUp: 0,
    ear: 0.2,
    eyesOpen: 0.92,
    sway: 0.4,
  },
  sad: {
    ...SITTING,
    headY: 2.2,
    headZ: 0.34,
    headPitch: 0.2,
    headTilt: 0.06,
    ear: 0.62,
    eyesOpen: 0.74,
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

// Four points each (x, y, z), from the base of the tail to its tip.
const TAIL_DOWN = [
  0.3, 0.24, -0.5, 1.2, 0.1, -0.7, 1.75, 0.2, 0, 1.6, 0.2, 0.75,
];
const TAIL_UP = [0.3, 0.24, -0.5, 1.5, 0, -0.6, 2.05, 0.95, -0.2, 1.45, 1.6, 0];
const TAIL_CURLED = [
  1.5, 0.45, -0.2, 2.35, 0.2, 0.5, 1.5, 0.16, 1.5, 0.2, 0.2, 1.3,
];

export type CatFrame = Channels & {
  tail: number[];
  /** Height off the cushion. */
  hop: number;
  /** Under 1 when landing, for a soft squash. */
  squash: number;
  /** Around 1, for the chest. */
  breathScale: number;
  /** -1 to 1, for the paw and the yarn. */
  bat: number;
  /** Lamp brightness. */
  lamp: number;
};

export const mix = (a: number, b: number, amount: number) =>
  a + (b - a) * amount;
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mixAll = (a: number[], b: number[], amount: number) =>
  a.map((value, i) => mix(value, b[i], amount));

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
      const stiffness = QUICK.has(name) ? 170 : 70;
      const damping = QUICK.has(name) ? 24 : 13.5;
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
    const breath = Math.sin(breathPhase) * value.breath;
    const sway = Math.sin(seconds * 1.9) * value.sway * liveliness;
    const jump = Math.abs(Math.sin(seconds * 4.2));

    const tail = mixAll(
      mixAll(TAIL_DOWN, TAIL_UP, value.tailUp),
      TAIL_CURLED,
      curl,
    );
    // The tip moves most.
    tail[6] += sway * 0.08;
    tail[9] += sway * 0.2;
    tail[10] += Math.max(0, sway) * 0.1;

    // An attentive cat blinks slowly.
    const lid =
      value.eyesOpen * (1 - blink(seconds, 4.6, mix(0.2, 0.55, value.nod)));
    // Now and then a sleepy eye opens part-way.
    const drowsy = curl * blink(seconds + 3, 9, 1.4) * 0.35;

    return {
      ...value,
      curl,
      tail,
      eyesOpen: clamp(lid + drowsy),
      headY: value.headY + breath * 0.022,
      headPitch:
        value.headPitch +
        // One gentle nod every two seconds, in time with the timer.
        Math.sin(seconds * Math.PI) * value.nod * 0.05 * liveliness,
      headTilt:
        value.headTilt +
        Math.sin(seconds * 0.9) * value.nod * 0.03 +
        Math.sin(seconds * 5) * value.play * 0.06,
      hop: jump * value.bounce * mix(0.16, 0.28, energy),
      squash: 1 - (1 - jump) ** 3 * value.bounce * 0.09,
      breathScale: 1 + breath * 0.02,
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
