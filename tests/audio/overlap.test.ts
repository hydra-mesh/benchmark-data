import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { decode, loadDataset, type Manifest } from "@hydra-mesh/benchmark-data";

interface Word {
  speaker: string;
  segment: string;
  startSample: number;
  endSample: number;
  text: string;
}

test("AMI word sidecars match both pinned audio manifests without downloading audio", async () => {
  const { manifest, cases } = await loadDataset("ami-overlap", {
    version: "1.0.0",
    offline: true,
  });
  assert.equal(manifest.sampleRateHz, 16000);
  assert.equal(cases.length, 8);
  assert.equal(manifest.license, "CC-BY-4.0");
  assert.equal(
    manifest.sourceSha256,
    JSON.parse(readFileSync("sources.json", "utf8")).ami[
      "AMICorpusAnnotations/ami_public_manual_1.6.2.zip"
    ],
  );
  const pins = {};
  for (const id of ["ami-array", "ami-headsets"]) {
    const bytes = readFileSync(`data/${id}/1.0.0/manifest.json`);
    const source: Manifest = JSON.parse(decode(bytes));
    Object.assign(pins, {
      [id]: {
        version: source.version,
        manifestSha256: createHash("sha256").update(bytes).digest("hex"),
      },
    });
    const overlap = source.cases.filter((c) => c.condition === "overlap");
    assert.deepEqual(
      cases.map((c) => c.id),
      overlap.map((c) => c.id),
    );
    let tokens = 0,
      segments = 0;
    for (const [i, c] of cases.entries()) {
      const audio = overlap[i];
      assert.equal(c.split, "evaluation");
      assert.equal(c.reference, null);
      assert.equal(c.tracks.length, 0);
      assert.deepEqual(c.metadata.origins, audio.origins);
      assert.equal(c.metadata.recordingId, audio.recordingId);
      assert.equal(c.metadata.sourceStartSample, audio.sourceStartSample);
      for (const input of audio.inputs) {
        assert.equal(input.sampleRateHz, manifest.sampleRateHz);
        assert.equal(input.startSample, 0);
        assert.equal(input.samples, c.metadata.samples);
      }
      const words: Word[] = JSON.parse(decode(c.inputs[0]));
      tokens += words.length;
      segments += new Set(words.map((w) => [w.speaker, w.segment].join("/")))
        .size;
      assert.deepEqual(
        words.map((w) => [w.speaker, w.startSample, w.endSample]),
        audio.wordActivity,
      );
      for (const w of words) {
        assert.ok(w.segment.startsWith(audio.recordingId + "."));
        assert.ok(w.text.trim());
      }
    }
    assert.equal(tokens, 129);
    assert.equal(segments, 23);
  }
  assert.deepEqual(manifest.audioDatasets, pins);
  await assert.rejects(
    loadDataset("ami-overlap", { offline: true, caseId: "ES2004a-01" }),
    /No matching cases/,
  );
});
