import { iterateSpeechBlocks, type Manifest } from "@hydra-mesh/benchmark-data";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, truncateSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { wav } from "../../dist/recipes/audio.js";
import assert from "node:assert/strict";

// A sparse file exercises offsets above 2 GiB without a download or a large Git object.
const root = mkdtempSync(join(tmpdir(), "hydra-sparse-"));
try {
  const samples = 2 ** 30,
    bytes = samples * 2 + 44;
  const header = wav(0, () => 0);
  header.writeUInt32LE(bytes - 8, 4);
  header.writeUInt32LE(bytes - 44, 40);
  const path = "silence.wav";
  writeFileSync(join(root, path), header);
  truncateSync(join(root, path), bytes);
  const hash = createHash("sha256").update(header);
  const zero = Buffer.alloc(1024 * 1024);
  for (let i = 0; i < 2048; i++) hash.update(zero);
  const id = "sparse",
    version = "1.0.0";
  const m: Manifest = {
    id,
    version,
    schemaVersion: 1,
    source: "generated",
    revision: "1",
    license: "MIT",
    task: "speech-transcription",
    cases: [
      {
        id,
        language: "nl",
        split: "smoke",
        origins: [id],
        reference: null,
        inputs: [
          {
            path,
            samples,
            bytes,
            startSample: 0,
            sampleRateHz: 16000,
            sha256: hash.digest("hex"),
          },
        ],
      },
    ],
  };
  writeFileSync(join(root, "manifest.json"), JSON.stringify(m));
  writeFileSync(
    join(root, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      datasets: [{ id, version, manifest: "manifest.json" }],
    }),
  );
  const start = performance.now();
  let cursor = 0;
  for await (const frame of iterateSpeechBlocks(id, { root })) {
    assert.equal(frame.startSample, cursor);
    assert.equal(frame.pcm[0], 0);
    cursor += frame.pcm.length;
  }
  assert.equal(cursor, samples);
  const ms = Math.round(performance.now() - start),
    peakMiB = process.resourceUsage().maxRSS / 1024;
  console.log(JSON.stringify({ id, bytes, ms, peakMiB }));
  assert.ok(peakMiB < 512, "Peak RSS budget exceeded");
  assert.ok(ms < 120000, "Time budget exceeded");
} finally {
  rmSync(root, { recursive: true, force: true });
}
