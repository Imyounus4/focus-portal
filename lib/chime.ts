/** Two soft bells, rising. */
const NOTES = [
  { hz: 659.25, after: 0 },
  { hz: 880, after: 0.35 },
  { hz: 659.25, after: 1.4 },
  { hz: 880, after: 1.75 },
];
const RING_SECONDS = 1.6;

/** Books the chime for a moment on the context's clock. Returns a cancel. */
export function bookChime(context: AudioContext, at: number): () => void {
  const bells = NOTES.map(({ hz, after }) => {
    const bell = context.createOscillator();
    const level = context.createGain();
    const start = at + after;
    bell.frequency.value = hz;
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(0.25, start + 0.02);
    level.gain.exponentialRampToValueAtTime(0.0001, start + RING_SECONDS);
    bell.connect(level).connect(context.destination);
    bell.start(start);
    bell.stop(start + RING_SECONDS);
    return bell;
  });
  return () => bells.forEach((bell) => bell.disconnect());
}
