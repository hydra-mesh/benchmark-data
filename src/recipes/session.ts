import { check } from "../core.js";
import { diceRoll, tabletop, turns, variants } from "../table.js";
import type { Variant } from "../table.js";
import { wav } from "./audio.js";

export const speechIds = turns.map((t) => t.id);
export const noiseIds = ["dice", "dog", "fan"];
export function scene(id: string, lines: Buffer[], noise: Buffer[]) {
  check(
    variants.some((name) => id === name),
    "Unknown tabletop variant",
  );
  const clips: Record<string, Float32Array> = {};
  for (const [i, b] of [...lines, ...noise].entries()) {
    clips[[...speechIds, ...noiseIds][i]] = Float32Array.from(
      { length: (b.length - 44) / 2 },
      (_, j) => b.readInt16LE(44 + 2 * j) / 32768,
    );
  }
  const tracks = tabletop(id as Variant, clips);
  const reference =
    id === "overlap"
      ? undefined
      : Buffer.from(turns.map((t) => t.text).join(" "));
  return {
    inputs: tracks.map((t) => wav(t.pcm.length, (i) => t.pcm[i] * 32768)),
    reference,
  };
}
export function dice() {
  const pcm = diceRoll();
  return wav(pcm.length, (i) => pcm[i] * 32768);
}

import { renderTable, seats } from "../table.js";
import type { TableSource } from "../table.js";
const samples = (b: Buffer) =>
  Float32Array.from(
    { length: (b.length - 44) / 2 },
    (_, i) => b.readInt16LE(44 + 2 * i) / 32768,
  );

/** Paired microphone controls use the exact same utterance gains and positions. */
export function readRoom(
  lines: { inputs: Buffer[]; reference?: Buffer }[],
  beds: Buffer[],
  busy: boolean,
) {
  let startSample = 8000;
  const order = ["A", "B", "C", "A"] as const;
  const sources: TableSource[] = [];
  const timeline = lines.map((c, i) => {
    const pcm = samples(c.inputs[0]);
    const seat = order[i];
    const slot = { seat, startSample, samples: pcm.length };
    sources.push({ pcm, position: seats[seat], startSample });
    startSample += pcm.length + 8000;
    return slot;
  });
  if (busy) {
    const [dice, dog, fan] = beds.map(samples);
    sources.push({
      pcm: Float32Array.from(
        { length: startSample },
        (_, i) => fan[i % fan.length],
      ),
      position: [1.2, 1.9, 0.82],
      startSample: 0,
      gain: 0.25,
    });
    sources.push({
      pcm: dice,
      position: [2.4, 1.8, 0.78],
      startSample: timeline[1].startSample + 8000,
      gain: 0.2,
    });
    sources.push({
      pcm: dog,
      position: [4.6, 1.9, 0.5],
      startSample: timeline[2].startSample,
      gain: 0.3,
    });
  }
  const tracks = renderTable(sources, startSample);
  const reference = Buffer.from(
    lines
      .map((c) => {
        check(c.reference, "Missing FLEURS reference");
        return c.reference.toString();
      })
      .join(" "),
  );
  return {
    inputs: tracks.map((t) => wav(t.pcm.length, (i) => t.pcm[i] * 32768)),
    reference,
    timeline,
  };
}
