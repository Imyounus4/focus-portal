/** Purring and rain, made in the browser so there are no files to download. */
export type CatSound = "purr" | "rain";

const LOOP_SECONDS = 4;

/** Noise that loops without a click. Brown noise is deeper than white. */
function noiseLoop(context: AudioContext, isBrown: boolean) {
  const length = context.sampleRate * LOOP_SECONDS;
  const fade = context.sampleRate / 4;
  const raw = new Float32Array(length + fade);
  let last = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    raw[i] = isBrown ? last * 3.5 : white;
  }

  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const mix = Math.min(1, i / fade);
    samples[i] =
      mix < 1
        ? raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix)
        : raw[i];
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

function filter(context: AudioContext, type: BiquadFilterType, hz: number) {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = hz;
  return node;
}

/** Makes `target` rise and fall `hz` times a second. */
function wobble(
  context: AudioContext,
  target: AudioParam,
  hz: number,
  depth: number,
) {
  const oscillator = context.createOscillator();
  const amount = context.createGain();
  oscillator.frequency.value = hz;
  amount.gain.value = depth;
  oscillator.connect(amount).connect(target);
  oscillator.start();
}

function addRain(context: AudioContext, output: AudioNode) {
  const source = noiseLoop(context, false);
  const level = context.createGain();
  level.gain.value = 0.09;
  source
    .connect(filter(context, "highpass", 500))
    .connect(filter(context, "lowpass", 5000))
    .connect(level)
    .connect(output);
  wobble(context, level.gain, 0.11, 0.02);
  source.start();
}

function addPurr(context: AudioContext, output: AudioNode) {
  const source = noiseLoop(context, true);
  const flutter = context.createGain();
  const breath = context.createGain();
  flutter.gain.value = 0.5;
  breath.gain.value = 0.7;
  source
    .connect(filter(context, "lowpass", 420))
    .connect(flutter)
    .connect(breath)
    .connect(output);
  // A purr is a rumble about 25 times a second, swelling with each breath.
  wobble(context, flutter.gain, 25, 0.5);
  wobble(context, breath.gain, 0.35, 0.3);
  source.start();
}

/** Starts a sound and returns a function that stops it. Call from a tap. */
export function playCatSound(sound: CatSound): () => void {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.setValueAtTime(0, context.currentTime);
  output.gain.linearRampToValueAtTime(1, context.currentTime + 0.6);
  output.connect(context.destination);
  if (sound === "rain") addRain(context, output);
  else addPurr(context, output);
  // Browsers can create it suspended, even inside a tap.
  void context.resume();
  return () => void context.close();
}
