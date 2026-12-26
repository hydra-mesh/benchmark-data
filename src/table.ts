import { check } from "./core.js";
import type { Track } from "./core.js";

export type Position = readonly [number, number, number];
export type TableSource = {
  pcm: Float32Array;
  startSample: number;
  position: Position;
  gain?: number;
};
export const seats = {
  A: [1.1, 1.3, 1.2],
  B: [3.9, 2.4, 1.2],
  C: [2.6, 3.2, 1.25],
} as const;
export const microphones = [
  { id: "laptop", position: [1.5, 1.5, 0.82], highPassHz: 95, lowPassHz: 7200 },
  { id: "phone", position: [3.5, 2.3, 0.85], highPassHz: 180, lowPassHz: 5200 },
] as const;
const dimensions = [5, 4, 2.7] as const;
const rate = 16000;

/** Free-field spreading plus six first-order image sources. All positions are in metres. */
export function renderTable(
  sources: readonly TableSource[],
  samples: number,
): Track[] {
  check(Number.isSafeInteger(samples) && samples > 0, "Invalid room duration");
  return microphones.map((mic) => {
    const mix = new Float64Array(samples);
    for (const { position, pcm, startSample, gain = 1 } of sources) {
      check(
        Number.isSafeInteger(startSample) &&
          startSample >= 0 &&
          startSample + pcm.length <= samples &&
          Number.isFinite(gain) &&
          position.length === 3 &&
          position.every((v, i) => v >= 0 && v <= dimensions[i]),
        "Invalid room source",
      );
      check(pcm.every(Number.isFinite), "Non-finite PCM");
      function path(point: readonly number[], reflection: number) {
        const distance = Math.hypot(
          ...point.map((v, i) => v - mic.position[i]),
        );
        const offset = startSample + Math.round((distance * rate) / 343);
        const scale = (reflection * gain * 0.48) / Math.max(0.35, distance);
        for (let i = 0; i < pcm.length && i + offset < samples; i++)
          mix[i + offset] += scale * pcm[i];
      }
      path(position, 1);
      for (let axis = 0; axis < 3; axis++)
        for (const wall of [0, dimensions[axis]]) {
          const image = [...position];
          image[axis] = 2 * wall - position[axis];
          path(image, axis === 2 ? 0.25 : 0.36);
        }
    }
    // Illustrative one-pole filters and phone limiter, no per-track normalisation.
    const hp = Math.exp((-2 * Math.PI * mic.highPassHz) / rate);
    const lp = Math.exp((-2 * Math.PI * mic.lowPassHz) / rate);
    let prev = 0,
      high = 0,
      low = 0;
    const pcm = Float32Array.from(mix, (x) => {
      high = hp * (high + x - prev);
      prev = x;
      low = lp * low + (1 - lp) * high;
      return Math.min(
        1,
        Math.max(-1, mic.id === "phone" ? Math.tanh(1.3 * low) : low),
      );
    });
    return { startSample: 0, sampleRateHz: rate, pcm };
  });
}

/** Three dice. Impacts get closer and quieter as each die loses energy. */
export function diceRoll(seed = 173): Float32Array {
  const out = new Float32Array(2 * rate);
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let die = 0; die < 3; die++) {
    let t = 0.1 + die * 0.036;
    for (let bounce = 0; bounce < 14; bounce++) {
      const start = Math.round(t * rate),
        pitch = 1600 + 2300 * rand();
      const gain = 0.38 * Math.pow(0.84, bounce);
      for (let j = 0; j < 800; j++) {
        const click = (rand() * 2 - 1) * Math.exp(-j / 26);
        const wood =
          0.38 *
          Math.sin((2 * Math.PI * (365 + die * 37) * j) / rate) *
          Math.exp(-j / 158);
        const edge =
          0.5 * Math.sin((2 * Math.PI * pitch * j) / rate) * Math.exp(-j / 49);
        out[start + j] += gain * (click + wood + edge);
      }
      t += 0.21 * Math.pow(0.8, bounce) + 0.012 + rand() * 0.02;
    }
  }
  return out;
}

export const turns = [
  {
    id: "turn",
    seat: "A",
    startSample: 8000,
    words: ["mijn", "beurt"],
    text: "Mijn beurt.",
  },
  {
    id: "attack",
    seat: "B",
    startSample: 36800,
    words: ["+attack", "+roll"],
    text: "Attack roll.",
  },
  {
    id: "advantage",
    seat: "A",
    startSample: 62400,
    words: ["ik", "rol", "met", "+advantage"],
    text: "Ik rol met advantage.",
  },
  {
    id: "result",
    seat: "A",
    startSample: 121600,
    words: ["achttien"],
    text: "Achttien.",
  },
] as const;
export const variants = [
  "quiet",
  "dice",
  "fan",
  "dog",
  "busy",
  "overlap",
] as const;
export type Variant = (typeof variants)[number];
export const duration = 160000;
export function schedule(variant: Variant) {
  return turns.map((t) => ({
    ...t,
    startSample:
      variant === "overlap" && t.id === "advantage" ? 44800 : t.startSample,
  }));
}
export function tabletop(
  variant: Variant,
  clips: Record<string, Float32Array>,
) {
  const active = variant === "busy" || variant === "overlap";
  const sources: TableSource[] = schedule(variant).map((t) => ({
    pcm: clips[t.id],
    startSample: t.startSample,
    position: seats[t.seat],
  }));
  if (active || variant === "fan")
    sources.push({
      pcm: clips.fan,
      position: [1.2, 1.9, 0.82],
      startSample: 0,
      gain: 0.75,
    });
  if (active || variant === "dice")
    sources.push({
      pcm: clips.dice,
      position: [2.4, 1.8, 0.78],
      startSample: 93600,
      gain: 0.55,
    });
  if (active || variant === "dog")
    sources.push({
      pcm: clips.dog,
      position: [4.6, 1.9, 0.5],
      startSample: 43200,
      gain: 0.88,
    });
  return renderTable(sources, duration);
}

/** Add repeatable background noise at the requested whole-clip signal/noise ratio. */
export function addNoise(
  track: Track,
  background: Track,
  snrDb: number,
  offset = 0,
): Track {
  check(
    track.sampleRateHz === background.sampleRateHz &&
      Number.isSafeInteger(offset) &&
      offset >= 0 &&
      Number.isFinite(snrDb) &&
      snrDb >= -60 &&
      snrDb <= 120,
    "Invalid background settings",
  );
  const noise = background.pcm;
  check(noise.length > 0 && track.pcm.length > 0, "Empty signal");
  const at = (i: number) => noise[((offset % noise.length) + i) % noise.length];
  let energy = 0,
    bed = 0;
  for (let i = 0; i < track.pcm.length; i++) {
    energy += track.pcm[i] ** 2;
    bed += at(i) ** 2;
  }
  check(
    energy > 0 && bed > 0 && Number.isFinite(energy + bed),
    "Undefined SNR",
  );
  const gain = Math.sqrt(energy / bed) * 10 ** (-snrDb / 20);
  const pcm = track.pcm.map((x, i) => x + gain * at(i));
  let peak = 1;
  for (const x of pcm) peak = Math.max(peak, Math.abs(x));
  if (peak > 1) for (let i = 0; i < pcm.length; i++) pcm[i] /= peak;
  return {
    sampleRateHz: track.sampleRateHz,
    startSample: track.startSample,
    pcm,
  };
}
