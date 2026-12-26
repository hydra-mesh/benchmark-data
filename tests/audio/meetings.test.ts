import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wordsIn, crop } from "../../dist/recipes/meetings.js";
import { mlsArchive } from "../../dist/recipes/mls.js";
import { wav } from "../../dist/recipes/audio.js";
import type { Manifest } from "@hydra-mesh/benchmark-data";

const read = (id: string): Manifest =>
  JSON.parse(readFileSync("data/" + id + "/1.0.0/manifest.json", "utf8"));
test("AMI excerpts retain PCM gain and reject truncation or clock mismatch", () => {
  const b = wav(6, (i) => [-32768, -1, 0, 1, 32767, 13][i]);
  assert.deepEqual(crop(b, 1, 4).subarray(44), b.subarray(46, 54));
  assert.throws(() => crop(b, -1, 3));
  assert.throws(() => crop(b, 1, 6));
  assert.throws(() => crop(b.subarray(0, -1), 0, 6));
  b.writeUInt32LE(44100, 24);
  assert.throws(() => crop(b, 0, 1));
});
test("AMI timing is local to the excerpt, keeps contractions and ignores punctuation elements", () => {
  const xml = `<w starttime="0.5" endtime="1.25">early</w>
 <w starttime="1" endtime="1.125">we&#39;re</w>
 <w starttime="1.125" endtime="1.125" punc="true">.</w>
 <w starttime="1.25" endtime="1.55">later</w>`;
  assert.deepEqual(wordsIn(xml, 16000, 8000), [
    { from: 0, to: 2000, text: "we're" },
  ]);
});
test("both real microphone pairs cover identical source intervals and keep overlap unscored", () => {
  const array = read("ami-array"),
    headsets = read("ami-headsets");
  assert.equal(array.cases.length, 24);
  assert.equal(headsets.cases.length, array.cases.length);
  assert.equal(array.cases.filter((c) => c.reference).length, 16);
  for (const [i, a] of array.cases.entries()) {
    const h = headsets.cases[i];
    const { inputs: ai, ...rest } = a,
      { inputs: hi, ...other } = h;
    assert.deepEqual(rest, other);
    assert.deepEqual(
      ai.map((f) => f.channel),
      ["Array1-01", "Array1-05"],
    );
    assert.equal(new Set([...ai, ...hi].map((f) => f.samples)).size, 1);
    assert.equal(new Set([...ai, ...hi].map((f) => f.sha256)).size, 4);
    if (a.condition === "solo") {
      assert.ok(a.reference);
      assert.ok(
        hi.some(
          (f) => f.channel === "Headset-" + "ABCD".indexOf(String(a.speaker)),
        ),
      );
      for (const [start, end] of a.wordSamples as number[][])
        assert.ok(start >= 0 && start <= end && end <= ai[0].samples!);
    } else {
      assert.equal(a.reference, null);
      const words = a.wordActivity as [string, number, number][];
      assert.ok(
        words.some(([s, start, end]) =>
          words.some(([t, x, y]) => s !== t && x < end && y > start),
        ),
      );
    }
  }
});
test("all Dutch MLS test clips have unique ids and are assigned to a pinned archive", () => {
  const rows = ["mls-nl", "mls-nl-3991", "mls-nl-4626"].flatMap(
    (id) => read(id).cases,
  );
  const sources = JSON.parse(readFileSync("sources.json", "utf8"))["mls-nl"];
  assert.equal(rows.length, 3075);
  assert.equal(new Set(rows.map((c) => c.id)).size, 3075);
  assert.equal(new Set(rows.map((c) => c.speaker)).size, 6);
  for (const c of rows) {
    assert.equal(c.archive, mlsArchive(c.id));
    assert.match(sources[mlsArchive(c.id)], /^[a-f0-9]{64}$/);
    assert.ok(c.reference && c.language === "nl" && c.split === "evaluation");
  }
  assert.throws(() => mlsArchive("../3034_2211_000000"));
});
