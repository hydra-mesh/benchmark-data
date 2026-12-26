import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createServer, type ServerResponse } from "node:http";
import { once } from "node:events";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  rmSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  utimesSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { download } from "../../dist/files.js";
import { cacheInfo, pruneCache } from "@hydra-mesh/benchmark-data";

const body = "hydra",
  sha = createHash("sha256").update(body).digest("hex");
function temp(t: TestContext) {
  const cacheDir = mkdtempSync(join(tmpdir(), "hydra-test-"));
  t.after(() => rmSync(cacheDir, { recursive: true, force: true }));
  return { cacheDir };
}
async function fixture(
  t: TestContext,
  send: (res: ServerResponse, n: number) => void,
) {
  const options = temp(t);
  let hits = 0;
  const server = createServer((_, res) => send(res, ++hits));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const url = "http://127.0.0.1:" + address.port;
  return {
    options,
    hits: () => hits,
    get: (extra = {}) => download(url, sha, { ...options, ...extra }),
    files: () => readdirSync(join(options.cacheDir, "sources")),
  };
}
test("a dropped stream and a transient HTTP error retry without publishing partial data", async (t) => {
  const f = await fixture(t, (res, n) => {
    if (n === 1) {
      res.writeHead(200, { "content-length": 5 });
      res.write("hy");
      setTimeout(() => res.destroy(), 10);
    } else if (n === 2) res.writeHead(503).end();
    else res.end(body);
  });
  const paths = await Promise.all(Array.from({ length: 12 }, () => f.get()));
  assert.equal(f.hits(), 3);
  assert.equal(new Set(paths).size, 1);
  assert.deepEqual(f.files(), [sha]);
  assert.equal(readFileSync(paths[0], "utf8"), body);
  writeFileSync(paths[0], "wrong");
  await assert.rejects(f.get(), /Corrupt source cache/);
  assert.equal(f.hits(), 3);
});
test("reject permanent errors, corrupt bodies and invalid deadlines without retries", async (t) => {
  const f = await fixture(t, (res, n) =>
    n === 1 ? res.writeHead(404).end() : res.end("corrupt"),
  );
  await assert.rejects(f.get({ downloadTimeoutMs: 0 }), /Invalid/);
  await assert.rejects(f.get(), /404/);
  await assert.rejects(f.get(), /hash mismatch/);
  assert.equal(f.hits(), 2);
  assert.deepEqual(f.files(), []);
});
test("a stalled body times out, cleans up and releases the shared request", async (t) => {
  const f = await fixture(t, (res, n) =>
    n <= 3 ? res.write("h") : res.end(body),
  );
  await assert.rejects(f.get({ downloadTimeoutMs: 250 }), {
    name: "TimeoutError",
  });
  assert.equal(f.hits(), 3);
  assert.deepEqual(f.files(), []);
  await f.get({ downloadTimeoutMs: 250 });
  assert.equal(f.hits(), 4);
});
test("cancellation during backoff stops retries", async (t) => {
  const controller = new AbortController();
  const f = await fixture(t, (res) => {
    res.writeHead(503).end();
    setTimeout(() => controller.abort(), 40);
  });
  await assert.rejects(f.get({ signal: controller.signal }), {
    name: "AbortError",
  });
  assert.equal(f.hits(), 1);
  assert.deepEqual(f.files(), []);
});
test("cache maintenance is bounded to completed objects, oldest first", async (t) => {
  const o = temp(t);
  assert.deepEqual(await cacheInfo(o), { files: 0, bytes: 0 });
  await assert.rejects(pruneCache(-1, o), /budget/);
  const files = join(o.cacheDir, "files"),
    sources = join(o.cacheDir, "sources");
  mkdirSync(files);
  mkdirSync(sources);
  const old = join(files, sha);
  writeFileSync(old, "abcd");
  utimesSync(old, 10, 10);
  writeFileSync(join(sources, sha), "new");
  writeFileSync(join(files, "temp.part"), "in progress");
  symlinkSync(join(files, "temp.part"), join(files, "b".repeat(64)));
  assert.deepEqual(await cacheInfo(o), { files: 2, bytes: 7 });
  assert.deepEqual(await pruneCache(3, o), { files: 1, bytes: 3 });
  assert.equal(readFileSync(join(sources, sha), "utf8"), "new");
  assert.deepEqual(await pruneCache(0, o), { files: 0, bytes: 0 });
  assert.equal(readdirSync(files).length, 2);
  const other = temp(t);
  symlinkSync(files, join(other.cacheDir, "files"));
  await assert.rejects(pruneCache(0, other), /Unsafe/);
});
