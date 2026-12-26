import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadDataset,
  loadSpeech,
  addNoise,
  prepareDataset,
  renderTable,
  schedule,
  seats,
} from "@hydra-mesh/benchmark-data";
import { words } from "../../dist/fixtures.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const energy = (pcm: Float32Array) => pcm.reduce((s, n) => s + n * n, 0);

test("table audio reconstructs with stable positions and audible near seats", async (t) => {
  const cacheDir = mkdtempSync(join(tmpdir(), "table-audio-"));
  t.after(() => rmSync(cacheDir, { recursive: true, force: true }));
  const dry = await loadSpeech("tabletop-lines");
  const {
    cases: [busy],
  } = await prepareDataset("tabletop-room", { offline: true, rebuild: true });
  const { cases } = await loadDataset("tabletop-variants", {
    offline: true,
    cacheDir,
  });
  assert.deepEqual(
    cases.map((c) => c.id),
    ["quiet", "dice", "fan", "dog", "overlap"],
  );
  assert.equal(busy.reference, dry.map((c) => c.reference).join(" "));
  assert.equal(cases.at(-1)?.reference, null);
  const [a, b] = cases[0].tracks.map((t) => t.pcm);
  for (const [i, t] of schedule("quiet").entries()) {
    const end = t.startSample + dry[i].pcm.length;
    const ratio =
      energy(a.subarray(t.startSample, end)) /
      energy(b.subarray(t.startSample, end));
    assert.ok(t.seat === "A" ? ratio > 2 : ratio < 0.5);
  }
  const overlap = schedule("overlap");
  assert.ok(
    overlap[1].startSample + dry[1].pcm.length > overlap[2].startSample,
  );
  for (const c of [busy, ...cases]) {
    assert.equal(c.tracks.length, 2);
    for (const track of c.tracks) {
      assert.equal(track.startSample, 0);
      assert.equal(track.pcm.length, 160000);
      assert.ok(track.pcm.every((x) => Math.abs(x) < 0.999));
    }
  }
  for (const c of dry) {
    const tokens = c.metadata.tokens as {
      text: string;
      startSample: number;
      samples: number;
    }[];
    assert.equal(
      tokens.map((t) => t.text).join(" "),
      c.reference?.toLowerCase().replaceAll(".", ""),
    );
    for (const t of tokens)
      assert.ok(
        t.startSample >= 0 && t.startSample + t.samples <= c.pcm.length,
      );
  }
});
test("noise injection targets whole-clip SNR without mutating input", async () => {
  const [signal] = await loadSpeech({ limit: 1 });
  const { cases } = await loadDataset("tabletop-noise");
  assert.deepEqual(
    cases.map((c) => c.id),
    ["dice", "dog", "fan"],
  );
  for (const c of cases) {
    const original = signal.pcm.slice();
    const out = addNoise(signal, c.tracks[0], 20);
    const residual = out.pcm.map((x, i) => x - original[i]);
    assert.ok(
      Math.abs(10 * Math.log10(energy(original) / energy(residual)) - 20) <
        0.001,
    );
    assert.deepEqual(signal.pcm, original);
  }
  const impulse = new Float32Array([1]);
  const pair = renderTable(
    [{ pcm: impulse, startSample: 100, position: seats.A }],
    1600,
  );
  assert.ok(pair[0].pcm.findIndex(Boolean) < pair[1].pcm.findIndex(Boolean));
  assert.throws(() =>
    renderTable([{ pcm: impulse, startSample: -1, position: seats.A }], 1600),
  );
});
test("dictionary headwords preserve spelling and group pronunciation variants", () => {
  const text = new TextEncoder();
  assert.deepEqual(words("nl", text.encode("één\r\nzee-egel\n")), [
    "één",
    "zee-egel",
  ]);
  assert.deepEqual(
    words("en", text.encode("read R EH1 D\nread(2) R IY1 D\n")),
    ["read"],
  );
});
test("MIT brand release, scheduler and storage threshold", async () => {
  const { cases } = await loadDataset("brand-actions", {
    version: "1.1.0",
    offline: true,
  });
  assert.equal(cases.length, 3);
  for (const id of ["worker-shares", "storage-boundary"])
    assert.equal(
      (await prepareDataset(id, { rebuild: true, offline: true })).cases.length,
      4,
    );
  const storage = await loadDataset("storage-boundary");
  assert.deepEqual(
    storage.cases.map((c) => c.reference),
    ["indexeddb", "indexeddb", "opfs", "opfs"],
  );
});
test("NL and EN room controls change noise while preserving reference and timing", async (t) => {
  const cacheDir = mkdtempSync(join(tmpdir(), "fleurs-room-"));
  t.after(() => rmSync(cacheDir, { recursive: true, force: true }));
  const { cases } = await loadDataset("fleurs-room", {
    offline: true,
    cacheDir,
  });
  for (const language of ["nl", "en"]) {
    const [clean, noisy] = cases.filter((c) => c.language === language);
    assert.ok(clean.reference);
    assert.equal(clean.reference, noisy.reference);
    assert.deepEqual(clean.metadata.timeline, noisy.metadata.timeline);
    for (const [j, track] of noisy.tracks.entries()) {
      assert.ok(track.pcm.length > 30 * 16000);
      assert.equal(track.pcm.length, clean.tracks[j].pcm.length);
      assert.notDeepEqual(track.pcm, clean.tracks[j].pcm);
      assert.ok(
        track.pcm.every((x) => Number.isFinite(x) && Math.abs(x) < 0.999),
      );
    }
  }
});
