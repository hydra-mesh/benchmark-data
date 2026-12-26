import {
  iterateSpeechBlocks,
  iterateSpeech,
  recordingPath,
  type Manifest,
} from "@hydra-mesh/benchmark-data";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const large = process.argv.includes("--large");
const root = process.env.HYDRA_DATA_ROOT ?? process.cwd();
const options = { offline: true, root, version: "1.0.0" };
const start = performance.now();
let total = 0;
for (const id of large
  ? [
      "mls-nl",
      "mls-nl-3991",
      "mls-nl-4626",
      "dnd-long",
      "dnd-live",
      "dnd-originals",
    ]
  : ["fleurs-smoke"]) {
  const m: Manifest = JSON.parse(
    readFileSync(
      join(root, "data", id, options.version, "manifest.json"),
      "utf8",
    ),
  );
  const before = performance.now();
  let bytes = 0,
    count = 0;
  if (id === "dnd-originals") {
    for (const c of m.cases) {
      await recordingPath(c.id, options);
      bytes += c.inputs[0].bytes;
      count++;
    }
  } else if (id === "dnd-long") {
    const samples = new Map<string, number>();
    for await (const frame of iterateSpeechBlocks(id, options)) {
      assert.equal(frame.startSample, samples.get(frame.epoch) ?? 0);
      samples.set(frame.epoch, frame.startSample + frame.pcm.length);
    }
    for (const c of m.cases) {
      assert.equal(samples.get(c.id), c.inputs[0].samples);
      bytes += c.inputs[0].bytes;
      count++;
    }
  } else {
    for await (const clip of iterateSpeech(id, options)) {
      assert.ok(clip.pcm.length);
      bytes += clip.inputs[0].byteLength;
      count++;
    }
  }
  assert.equal(count, m.cases.length);
  total += bytes;
  console.log(
    JSON.stringify({
      id,
      count,
      bytes,
      peakMiB: process.resourceUsage().maxRSS / 1024,
      ms: Math.round(performance.now() - before),
    }),
  );
}
const ms = Math.round(performance.now() - start);
const peakMiB = process.resourceUsage().maxRSS / 1024;
console.log(JSON.stringify({ node: process.version, total, ms, peakMiB }));
assert.ok(total >= (large ? 3900000000 : 2000000), "Incomplete run");
assert.ok(peakMiB < (large ? 512 : 256), "Peak RSS budget exceeded");
assert.ok(ms < (large ? 180000 : 10000), "Time budget exceeded");
