import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as browser from "@hydra-mesh/benchmark-data/browser";
import { monoResponse } from "../../dist/recipes/impulses.js";
import { prepareDataset } from "@hydra-mesh/benchmark-data";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("served files use the browser verifier, including failed and corrupt responses", async (t) => {
  const options = { root: "https://example.invalid/", limit: 1 };
  let mode = "ok";
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    if (mode === "missing") return new Response(null, { status: 404 });
    if (mode === "corrupt" && url.pathname.endsWith(".wav"))
      return new Response("wrong");
    return new Response(new Uint8Array(await readFile("." + url.pathname)));
  });
  assert.ok((await browser.listDatasets(options)).length > 0);
  assert.equal((await browser.loadSpeech(options)).length, 1);
  assert.equal((await browser.loadDataset("silence", options)).cases.length, 1);
  for await (const clip of browser.iterateSpeech("fleurs-smoke", options))
    assert.ok(clip.reference);
  mode = "corrupt";
  await assert.rejects(browser.loadSpeech(options), /Integrity/);
  mode = "missing";
  await assert.rejects(browser.listDatasets(options), /404/);
});
test("DTU decoder rejects truncation and folds a silent 64-channel response", () => {
  assert.throws(() => monoResponse(Buffer.alloc(10)), /Invalid/);
  const b = Buffer.alloc(7372844);
  b.write("RIFF");
  b.write("WAVEfmt ", 8);
  b.write("data", 36);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(64, 22);
  b.writeUInt32LE(48000, 24);
  b.writeUInt16LE(24, 34);
  assert.ok(
    monoResponse(b)
      .subarray(44)
      .every((v) => v === 0),
  );
});
test("the living room recipe rebuilds offline even with an empty cache", async (t) => {
  const cacheDir = mkdtempSync(join(tmpdir(), "room-"));
  t.after(() => rmSync(cacheDir, { force: true, recursive: true }));
  const data = await prepareDataset("tabletop-living-room", {
    cacheDir,
    offline: true,
    rebuild: true,
  });
  assert.equal(data.cases.length, 4);
});
