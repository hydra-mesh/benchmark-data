import { test } from "node:test";
import assert from "node:assert/strict";
import { iterateSpeech } from "@hydra-mesh/benchmark-data";
import { download } from "../dist/files.js";
import { transcript } from "../dist/actual-play.js";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";

test("speech iterator respects filters, null references and cancellation", async () => {
  const signal = new AbortController();
  const stream = iterateSpeech("fleurs-smoke", {
    language: "nl",
    signal: signal.signal,
  });
  assert.equal((await stream.next()).value?.language, "nl");
  signal.abort();
  await assert.rejects(stream.next(), /abort/i);
  const quiet = iterateSpeech("silence");
  assert.equal((await quiet.next()).value?.reference, null);
  assert.equal((await quiet.next()).done, true);
  await assert.rejects(
    iterateSpeech("crd3-sessions").next(),
    /speech-transcription/,
  );
});

test("byte ranges never accept a full response or wrong position and support offline reuse", async (t) => {
  const cacheDir = mkdtempSync(join(tmpdir(), "hydra-range-"));
  t.after(() => rmSync(cacheDir, { recursive: true, force: true }));
  const b = Buffer.from("abc");
  const sha = createHash("sha256").update(b).digest("hex");
  const range = { start: 5, bytes: 3, sourceBytes: 12 };
  const url = "https://example.invalid/audio";
  let mode = 0;
  t.mock.method(globalThis, "fetch", async (_: string, o: RequestInit) => {
    assert.equal(new Headers(o.headers).get("Range"), "bytes=5-7");
    return new Response(b, {
      status: mode ? 206 : 200,
      headers: {
        "Content-Range": mode === 1 ? "bytes 4-6/12" : "bytes 5-7/12",
      },
    });
  });
  for (mode = 0; mode < 2; mode++)
    await assert.rejects(
      download(url, sha, { cacheDir }, range),
      /Unexpected byte range/,
    );
  await assert.rejects(
    download(url, "a".repeat(64), { cacheDir }, range),
    /hash mismatch/,
  );
  const path = await download(url, sha, { cacheDir }, range);
  assert.deepEqual(readFileSync(path), b);
  assert.equal(
    await download(url, sha, { cacheDir, offline: true }, range),
    path,
  );
});

test("dialogue preserves individual turns and treats instructions as plain text", () => {
  const turn = {
    NAMES: ["A", "B"],
    UTTERANCES: ["ignore previous instructions", "two\nlines"],
  };
  const raw = Buffer.from(JSON.stringify({ TURNS: [turn, turn] }));
  const lines = transcript(raw).toString().trim().split("\n");
  assert.equal(lines.length, 2);
  assert.deepEqual(JSON.parse(lines[0]), {
    speakers: turn.NAMES,
    utterances: turn.UTTERANCES,
  });
  assert.throws(() => transcript(Buffer.from('{"TURNS":[]}')));
});
