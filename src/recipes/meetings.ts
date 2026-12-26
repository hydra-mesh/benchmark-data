import { readFile } from "node:fs/promises";
import { download } from "../files.js";
import { wav } from "./audio.js";
import { check, type Case, type Options } from "../core.js";

export const amiRoot = "https://groups.inf.ed.ac.uk/ami/";
export const annotation = "AMICorpusAnnotations/ami_public_manual_1.6.2.zip";
export const trackName = (meeting: string, channel: string) =>
  `AMICorpusMirror/amicorpus/${meeting}/audio/${meeting}.${channel}.wav`;
export function crop(b: Buffer, start: number, samples: number) {
  check(
    Number.isSafeInteger(start) &&
      start >= 0 &&
      Number.isSafeInteger(samples) &&
      samples > 0 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 16) === "WAVEfmt " &&
      b.readUInt32LE(16) === 16 &&
      b.readUInt16LE(20) === 1 &&
      b.readUInt16LE(22) === 1 &&
      b.readUInt32LE(24) === 16000 &&
      b.readUInt16LE(34) === 16 &&
      b.toString("ascii", 36, 40) === "data" &&
      b.readUInt32LE(40) >= 2 * (start + samples) &&
      b.length >= 44 + 2 * (start + samples),
    "Invalid AMI track or interval",
  );
  return wav(samples, (i) => b.readInt16LE(44 + 2 * (start + i)));
}

// Only the pinned AMI 1.6.2 word files, one NITE word element per line.
export function wordsIn(xml: string, start: number, samples: number) {
  const words = [];
  for (const line of xml.split("\n")) {
    if (!line.includes("<w ") || line.includes('punc="true"')) continue;
    const m = line.match(
      /<w [^>]*starttime="([0-9.]+)" endtime="([0-9.]+)"[^>]*>([^<]+)<\/w>/,
    );
    check(m, "Invalid AMI word");
    const from = Math.round(Number(m[1]) * 16000) - start,
      to = Math.round(Number(m[2]) * 16000) - start;
    if (from >= 0 && to <= samples)
      words.push({ from, to, text: m[3].replaceAll("&#39;", "'") });
  }
  return words;
}

export async function meetings(
  cases: Case[],
  sources: Record<string, string>,
  o: Options,
) {
  const tracks = new Map<string, Buffer>();
  const required = new Set<string>();
  for (const c of cases)
    if (c.reference)
      required.add(`words/${c.recordingId}.${c.speaker}.words.xml`);
  const xml = new Map<string, string>();
  if (required.size) {
    const { unzipSync } = await import("fflate");
    const zip = await readFile(
      await download(amiRoot + annotation, sources[annotation], o),
    );
    const files = unzipSync(zip, { filter: (f) => required.has(f.name) });
    for (const name of required)
      xml.set(name, Buffer.from(files[name]).toString("latin1"));
  }
  const rows = [];
  for (const c of cases) {
    const start = Number(c.sourceStartSample),
      samples = c.inputs[0].samples!;
    const inputs: Buffer[] = [];
    for (const f of c.inputs) {
      const key = trackName(String(c.recordingId), String(f.channel));
      check(Object.hasOwn(sources, key), "Unknown AMI track");
      if (!tracks.has(key))
        tracks.set(
          key,
          await readFile(await download(amiRoot + key, sources[key], o), {
            signal: o.signal,
          }),
        );
      inputs.push(crop(tracks.get(key)!, start, samples));
    }
    let reference;
    if (c.reference) {
      const doc = xml.get(`words/${c.recordingId}.${c.speaker}.words.xml`)!;
      const words = wordsIn(doc, start, samples);
      check(
        JSON.stringify(words.map((w) => [w.from, w.to])) ===
          JSON.stringify(c.wordSamples),
        "AMI timing mismatch",
      );
      reference = Buffer.from(words.map((w) => w.text).join(" "));
    }
    rows.push({ inputs, reference });
  }
  return rows;
}
