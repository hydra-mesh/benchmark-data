// Rebuild the published 1.0.0 files from pinned annotations, never from ASR output.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DOMParser } from "@xmldom/xmldom";
import { unzipSync } from "fflate";
import type { Manifest } from "@hydra-mesh/benchmark-data";
import { download } from "../dist/files.js";
import { amiRoot, annotation } from "../dist/recipes/meetings.js";
import { round } from "../dist/recipes/audio.js";

const [output, archive] = process.argv.slice(2);
assert(output, "Usage: npm run rebuild:overlap -- NEW_DIRECTORY [AMI_ZIP]");
const digest = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const sha = JSON.parse(readFileSync("sources.json", "utf8")).ami[annotation];
const zip = readFileSync(
  archive ??
    (await download(amiRoot + annotation, sha, {
      cacheDir: process.env.HYDRA_DATA_CACHE,
    })),
);
assert.equal(digest(zip), sha, "Unexpected AMI archive SHA-256");
function parent(id: string) {
  const bytes = readFileSync(`data/${id}/1.0.0/manifest.json`);
  const m: Manifest = JSON.parse(bytes.toString());
  return {
    m,
    pin: { version: m.version, manifestSha256: digest(bytes) },
    clips: m.cases.filter((c) => c.condition === "overlap"),
  };
}
const array = parent("ami-array"),
  headsets = parent("ami-headsets");
assert.deepEqual(
  array.clips.map((c) => c.id),
  headsets.clips.map((c) => c.id),
);
const names = new Set<string>();
for (const clip of array.clips)
  for (const speaker of "ABCD")
    for (const kind of ["words", "segments"])
      names.add(`${kind}/${clip.recordingId}.${speaker}.${kind}.xml`);
const files = unzipSync(zip, { filter: (f) => names.has(f.name) });
function xml(path: string) {
  const source = Buffer.from(files[path]).toString("latin1");
  return new DOMParser().parseFromString(source, "application/xml");
}
function tokensFor(
  stem: string,
  speaker: string,
  offset: number,
  samples: number,
) {
  const segments = new Map<string, string>();
  for (const segment of Array.from(
    xml("segments/" + stem + ".segments.xml").getElementsByTagName("segment"),
  )) {
    const id = segment.getAttribute("nite:id");
    assert(id);
    for (const child of Array.from(
      segment.getElementsByTagName("nite:child"),
    )) {
      const ids = Array.from(
        (child.getAttribute("href") ?? "").matchAll(/\.words(\d+)\)/g),
        (m) => Number(m[1]),
      );
      assert(ids.length === 1 || ids.length === 2);
      for (let i = ids[0]; i <= ids.at(-1)!; i++) {
        const key = stem + ".words" + i;
        assert(!segments.has(key), "Ambiguous segment for " + key);
        segments.set(key, id);
      }
    }
  }
  const tokens = [];
  for (const word of Array.from(
    xml("words/" + stem + ".words.xml").getElementsByTagName("w"),
  )) {
    if (word.getAttribute("punc") === "true") continue;
    const local = (name: string) =>
      round(Number(word.getAttribute(name)) * 16000) - offset;
    const startSample = local("starttime"),
      endSample = local("endtime");
    if (startSample >= samples || endSample <= 0) continue;
    const segment = segments.get(word.getAttribute("nite:id") ?? ""),
      text = word.textContent;
    assert(
      segment &&
        text &&
        startSample >= 0 &&
        startSample < endSample &&
        endSample <= samples,
      "Invalid or clipped token",
    );
    tokens.push({ speaker, segment, startSample, endSample, text });
  }
  return tokens;
}
// Preserve the spaces inside each single-line JSON object in version 1.0.0.
function line(token: object) {
  return (
    "{" +
    Object.entries(token)
      .map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v))
      .join(", ") +
    "}"
  );
}
const result = new Map<string, Buffer>();
const cases = array.clips.map((clip, i) => {
  const { id, language, split, origins, recordingId, sourceStartSample } = clip;
  const shared = {
    id,
    language,
    split,
    origins,
    recordingId,
    sourceStartSample,
  };
  const samples = clip.inputs[0].samples!;
  const tokens = Array.from("ABCD", (s) =>
    tokensFor(recordingId + "." + s, s, Number(sourceStartSample), samples),
  )
    .flat()
    .sort((a, b) => a.startSample - b.startSample);
  for (const other of [clip, headsets.clips[i]]) {
    assert.equal(other.split, "evaluation");
    for (const [key, value] of Object.entries(shared))
      assert.deepEqual(other[key], value);
    for (const track of other.inputs)
      assert.deepEqual(
        [track.sampleRateHz, track.startSample, track.samples],
        [16000, 0, samples],
      );
    assert.deepEqual(
      other.wordActivity,
      tokens.map((t) => [t.speaker, t.startSample, t.endSample]),
    );
  }
  const path = id + ".json",
    payload = Buffer.from("[\n  " + tokens.map(line).join(",\n  ") + "\n]\n");
  result.set(path, payload);
  return {
    ...shared,
    samples,
    inputs: [{ path, sha256: digest(payload), bytes: payload.length }],
    reference: null,
  };
});
const { annotationSource, license, licenseUrl, attribution } = headsets.m;
const manifest = {
  schemaVersion: 1,
  id: "ami-overlap",
  version: "1.0.0",
  task: "speech-annotations",
  external: false,
  sampleRateHz: 16000,
  source: annotationSource,
  revision: "AMI public manual annotations 1.6.2",
  sourceSha256: sha,
  license,
  licenseUrl,
  attribution,
  transformation:
    "Extract lexical tokens without punctuation tags. Retain NITE segment IDs. Round times to 16 kHz samples relative to each excerpt.",
  audioDatasets: { "ami-array": array.pin, "ami-headsets": headsets.pin },
  cases,
};
result.set(
  "manifest.json",
  Buffer.from(JSON.stringify(manifest, null, 2) + "\n"),
);
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
for (const [path, data] of result)
  writeFileSync(join(output, path), data, { flag: "wx" });
