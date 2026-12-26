import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  cpSync,
  symlinkSync,
  unlinkSync,
  rmSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { Ajv2020 } from "ajv/dist/2020.js";
import {
  loadSpeech,
  iterateSpeechBlocks,
  loadDataset,
  listDatasets,
  decode,
  frames,
  prepareDataset,
  validateCollection,
  validateDataset,
} from "@hydra-mesh/benchmark-data";
import type { Manifest, FileInfo, Entry } from "@hydra-mesh/benchmark-data";

const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "hydra-data-"));
  const catalog = json("catalog.json");
  const entry: Entry = catalog.datasets[0];
  catalog.datasets = [entry];
  const p = join(root, entry.manifest);
  const manifest: Manifest = json(entry.manifest);
  const folder = join(root, "data/fleurs-smoke/1.0.0");
  cpSync("data/fleurs-smoke/1.0.0", folder, { recursive: true });
  function save() {
    writeFileSync(join(root, "catalog.json"), JSON.stringify(catalog));
    writeFileSync(p, JSON.stringify(manifest));
  }
  function replace(f: FileInfo, b: Buffer) {
    writeFileSync(join(folder, f.path), b);
    f.bytes = b.length;
    f.sha256 = sha(b);
    save();
  }
  save();
  return {
    root,
    folder,
    catalog,
    manifest,
    save,
    replace,
    clean: () => rmSync(root, { recursive: true, force: true }),
  };
}
test("schema 2020-12 and offline validation", async () => {
  const ajv = new Ajv2020({ strict: false });
  const validate = ajv.compile(json("schemas/manifest.schema.json"));
  assert.equal(
    ajv.validate(json("schemas/catalog.schema.json"), json("catalog.json")),
    true,
  );
  for (const entry of await listDatasets())
    assert.ok(validate(json(entry.manifest)), ajv.errorsText(validate.errors));
  assert.equal(
    (await validateCollection()).length,
    json("catalog.json").datasets.length,
  );
});
test("mono speech, literal UTF-8, filtering and pins", async () => {
  const clips = await loadSpeech();
  assert.equal(clips.length, 8);
  assert.equal(
    clips[0].reference,
    readFileSync("data/fleurs-smoke/1.0.0/10042455874761876908.txt", "utf8"),
  );
  assert.equal(clips[0].pcm.length, 103680);
  assert.equal(clips[0].sampleRateHz, 16000);
  const [clip] = await loadSpeech({
    language: "en",
    split: "smoke",
    limit: 1,
    offline: true,
  });
  assert.equal(clip.language, "en");
  assert.equal(
    clip.pcm[1000],
    Buffer.from(clip.inputs[0]).readInt16LE(2044) / 32768,
  );
  await assert.rejects(
    loadDataset("fleurs-smoke", { manifestSha256: "0".repeat(64) }),
    /hash mismatch/,
  );
  await assert.rejects(
    loadDataset("fleurs-smoke", { version: "nope" }),
    /Unknown dataset/,
  );
  await assert.rejects(
    loadSpeech("fleurs-smoke", { split: "evaluation" }),
    /No matching/,
  );
  await assert.rejects(loadSpeech("peer-frames"), /speech-transcription/);
});
test("replay stays continuous, supports resumption, cancellation and tails", async () => {
  const [c] = await loadSpeech("fleurs-smoke", { limit: 1 });
  let next = 13;
  for await (const f of c.frames({ epoch: "session", fromSample: next })) {
    assert.equal(f.startSample, next);
    assert.equal(f.epoch, "session");
    assert.equal(f.pcm.length, Math.min(320, c.pcm.length - next));
    assert.deepEqual(f.pcm, c.pcm.subarray(next, next + 320));
    next += f.pcm.length;
  }
  assert.equal(next, c.pcm.length);
  await assert.rejects(c.frames({ frameSamples: 0 }).next());
  await assert.rejects(c.frames({ signal: AbortSignal.abort() }).next(), {
    name: "AbortError",
  });
  await assert.rejects(
    loadSpeech("fleurs-smoke", { signal: AbortSignal.abort() }),
    { name: "AbortError" },
  );
});
test("tracks are independent and missing references stay null", async () => {
  const {
    cases: [c],
  } = await loadDataset("room-pair");
  assert.equal(c.tracks.length, 2);
  assert.equal(c.reference, null);
  assert.equal(c.tracks[0].pcm.length, c.tracks[1].pcm.length);
  assert.notDeepEqual(c.tracks[0].pcm, c.tracks[1].pcm);
  const f = await frames(c.tracks[1]).next();
  assert.equal(f.value!.startSample, 0);
  const [silent] = await loadSpeech("silence");
  assert.equal(silent.reference, null);
  assert.ok(silent.pcm.every((x) => x === 0));
});
test("non-audio tasks expose bytes and references", async () => {
  const {
    cases: [c],
  } = await loadDataset("nl-facts");
  assert.ok(decode(c.inputs[0]).includes("munten"));
  assert.equal(c.reference, "drie");
  assert.equal((await loadDataset("device-arrays")).cases[0].inputs.length, 2);
  assert.equal((await loadDataset("peer-frames")).cases.length, 9);
});
test("rebuild synthetic cases byte for byte", async () => {
  for (const id of [
    "nl-facts",
    "device-arrays",
    "peer-frames",
    "placement",
    "silence",
    "room-pair",
    "clock-pair",
  ])
    await prepareDataset(id, { offline: true, rebuild: true });
});
test("reject duplicate keys, invalid paths, symlinks and missing files", async (t) => {
  const x = fixture();
  t.after(x.clean);
  const validate = () => validateCollection({ root: x.root });
  const e = x.catalog.datasets[0];
  x.catalog.datasets.push(e);
  x.save();
  await assert.rejects(validate(), /duplicate dataset/);
  x.catalog.datasets.pop();
  const c = x.manifest.cases[0];
  x.manifest.cases.push(c);
  x.save();
  await assert.rejects(validate(), /duplicate case/);
  x.manifest.cases.pop();
  const original = c.inputs[0].path;
  c.inputs[0].path = x.manifest.cases[1].inputs[0].path;
  x.save();
  await assert.rejects(validate(), /Conflicting file/);
  c.inputs[0].path = original;
  for (const path of [
    "/absolute",
    "../outside",
    "x/../../a",
    "C:/folder",
    "a\\b",
    "./file",
    "%2e%2e/file",
  ]) {
    c.inputs[0].path = path;
    x.save();
    await assert.rejects(validate(), /Unsafe path/);
  }
  c.inputs[0].path = original;
  x.save();
  const file = join(x.folder, original);
  unlinkSync(file);
  await assert.rejects(validate(), /Missing file/);
  symlinkSync(join(x.root, "catalog.json"), file);
  await assert.rejects(validate(), /Unsafe file/);
  e.manifest = "../outside";
  x.save();
  await assert.rejects(validate(), /Unsafe path/);
});
test("lineage and content prevent split leaks", async (t) => {
  const x = fixture();
  t.after(x.clean);
  const [a, b] = x.manifest.cases;
  b.split = "evaluation";
  b.origins = a.origins;
  x.save();
  await assert.rejects(validateCollection({ root: x.root }), /Split overlap/);
  b.origins = ["different"];
  b.inputs = a.inputs;
  x.save();
  await assert.rejects(validateCollection({ root: x.root }), /Split overlap/);
});
test("detect corruption, header tampering, timing and invalid text even after rehash", async (t) => {
  const x = fixture();
  t.after(x.clean);
  const c = x.manifest.cases[0],
    f = c.inputs[0],
    path = join(x.folder, f.path);
  const validate = () => validateDataset("fleurs-smoke", { root: x.root });
  const original = readFileSync(path);
  const b = Buffer.from(original);
  b.writeUInt32LE(8000, 24);
  writeFileSync(path, b);
  await assert.rejects(validate(), /Integrity/);
  x.replace(f, b);
  await assert.rejects(validate(), /Invalid WAV/);
  x.replace(f, original);
  for (const start of [-1, 1, 1.5]) {
    f.startSample = start;
    x.save();
    await assert.rejects(validate());
  }
  f.startSample = 0;
  f.samples!++;
  x.save();
  await assert.rejects(validate(), /Invalid WAV/);
  f.samples!--;
  for (const bad of [Buffer.from(" "), Buffer.from([0xff]), Buffer.from([0])]) {
    x.replace(c.reference!, bad);
    await assert.rejects(validate());
  }
});
test("automatic source fetch, offline content cache, materialization and access boundaries", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "hydra-cache-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cacheDir = join(root, "cache");
  const catalog = json("catalog.json");
  for (const e of catalog.datasets) cpSync(e.manifest, join(root, e.manifest));
  writeFileSync(join(root, "catalog.json"), JSON.stringify(catalog));
  const entry = catalog.datasets.find((x: Entry) => x.id === "crd3-sizing");
  const path = join(root, entry.manifest);
  const m: Manifest = json(path);
  const c = m.cases[0];
  const body = Buffer.from(
    JSON.stringify({ TURNS: [{ UTTERANCES: ["a [stage]  b"] }] }),
  );
  const sources = json("sources.json");
  // Use an already verified upstream payload in live CI. An invalid response must never enter the cache.
  assert.ok(sources[m.id][c.id]);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(body);
  });
  const opts = { root, cacheDir, caseId: c.id };
  await assert.rejects(
    loadDataset(m.id, { ...opts, offline: true }),
    /Offline/,
  );
  await assert.rejects(loadDataset(m.id, opts), /hash mismatch/);
  assert.equal(calls, 1);
  await assert.rejects(
    loadDataset("brand-actions", { root, cacheDir }),
    /sourceDir/,
  );
  await assert.rejects(
    loadDataset("esc-room", { root, cacheDir }),
    /nonCommercial/,
  );
  assert.equal(calls, 1);
  const f = c.inputs[0];
  const payload = Buffer.from("cached fixture");
  f.bytes = payload.length;
  f.sha256 = sha(payload);
  writeFileSync(path, JSON.stringify(m));
  const cacheFile = join(cacheDir, "files", f.sha256);

  mkdirSync(join(cacheDir, "files"), { recursive: true });
  writeFileSync(cacheFile, payload);
  const result = await loadDataset(m.id, { ...opts, offline: true });
  assert.equal(decode(result.cases[0].inputs[0]), "cached fixture");
  const dest = join(root, "data", m.id, m.version, f.path);
  assert.equal(existsSync(dest), false);
  await prepareDataset(m.id, { ...opts, offline: true });
  assert.deepEqual(readFileSync(dest), payload);
  await validateDataset(m.id, opts);
});

test("block replay matches full PCM and checks each block after full verification", async (t) => {
  const x = fixture();
  t.after(x.clean);
  const options = { root: x.root, limit: 1 };
  const [clip] = await loadSpeech(options);
  let n = 0;
  for await (const frame of iterateSpeechBlocks("fleurs-smoke", options)) {
    assert.equal(frame.epoch, clip.id);
    assert.equal(frame.startSample, n);
    assert.deepEqual(frame.pcm, clip.pcm.slice(n, n + frame.pcm.length));
    n += frame.pcm.length;
  }
  assert.equal(n, clip.pcm.length);
  const stream = iterateSpeechBlocks("fleurs-smoke", options);
  await stream.next();
  const path = join(x.folder, x.manifest.cases[0].inputs[0].path);
  const b = readFileSync(path);
  b[44 + 131072] ^= 1;
  writeFileSync(path, b);
  await assert.rejects(stream.next(), /Integrity/);
  await assert.rejects(
    iterateSpeechBlocks("fleurs-smoke", options).next(),
    /Integrity/,
  );
});
