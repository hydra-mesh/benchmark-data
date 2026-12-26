import { readFile } from "node:fs/promises";
import { download } from "../files.js";
import { check, type Options, type Case } from "../core.js";
import { wav } from "./audio.js";
export const archiveURL = "https://ndownloader.figshare.com/files/17458448";
export const archiveHash =
  "6fdf95e90d633e3776b3581cb89c08a32b7d441b377f24885bcf12eee046d033";

// Fold the 64 AVIL loudspeaker feeds to a pressure proxy. Preserve the DC
// transfer gain on decimation, rather than normalising each impulse.
export function monoResponse(b: Buffer) {
  check(
    b.length === 7372844 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 16) === "WAVEfmt " &&
      b.readUInt16LE(20) === 1 &&
      b.readUInt16LE(22) === 64 &&
      b.readUInt32LE(24) === 48000 &&
      b.readUInt16LE(34) === 24 &&
      b.toString("ascii", 36, 40) === "data",
    "Invalid DTU impulse",
  );
  const mono = new Float64Array(38400);
  for (let i = 0; i < mono.length; i++)
    for (let ch = 0; ch < 64; ch++)
      mono[i] += b.readIntLE(44 + 192 * i + 3 * ch, 3) / 8388608;
  const fir = Array.from({ length: 193 }, (_, i) => {
    const t = i - 96,
      a = (2 * Math.PI * 7400 * t) / 48000;
    return (t ? Math.sin(a) / a : 1) * (1 + Math.cos((Math.PI * t) / 96));
  });
  const scale = (3 * 32768) / fir.reduce((a, b) => a + b);
  return wav(12800, (i) => {
    let s = 0;
    for (let j = 0; j < fir.length; j++)
      s += fir[j] * (mono[3 * i + j - 96] ?? 0);
    check(Math.abs(s * scale) < 32767, "Clipped response");
    return s * scale;
  });
}
export async function impulses(cases: Case[], o: Options) {
  const { unzipSync } = await import("fflate");
  const selected = new Set(cases.map((c) => c.id + ".wav"));
  const files = unzipSync(
    await readFile(await download(archiveURL, archiveHash, o)),
    { filter: (f) => selected.has(f.name) },
  );
  return cases.map((c) => ({
    inputs: [monoResponse(Buffer.from(files[c.id + ".wav"]))],
  }));
}
