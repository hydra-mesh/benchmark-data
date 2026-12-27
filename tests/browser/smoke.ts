import { chromium, firefox, webkit } from "playwright-core";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { validateCollection } from "@hydra-mesh/benchmark-data";

// Exercise the browser entry as native ESM with a virtual, offline HTTPS origin.
const allowed = new Set([
  "catalog.json",
  "dist/browser.js",
  "dist/core.js",
  "dist/fixtures.js",
  "dist/table.js",
  "dist/living-room.js",
]);
for (const item of await validateCollection()) {
  allowed.add(item.manifest);
  const manifest = JSON.parse(await readFile(item.manifest, "utf8"));
  if (
    item.id === "fleurs-smoke" ||
    item.id === "room-pair" ||
    item.id === "living-room-ir"
  ) {
    for (const c of manifest.cases)
      for (const f of [...c.inputs, c.reference].filter(Boolean))
        allowed.add(item.manifest.replace("manifest.json", f.path));
  }
}
const engine = process.argv[2] ?? "chromium";
assert.ok(engine === "chromium" || engine === "firefox" || engine === "webkit");
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath:
    engine === "chromium"
      ? (process.env.CHROMIUM ?? "/usr/bin/chromium")
      : undefined,
});
try {
  const page = await browser.newPage();
  const requests: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.slice(1);
    if (url.origin !== "https://test.invalid") return route.abort();
    if (!path)
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html>",
      });
    if (!allowed.has(path)) return route.abort();
    requests.push(path);
    await route.fulfill({
      path,
      contentType: path.endsWith(".js")
        ? "text/javascript"
        : "application/octet-stream",
    });
  });
  await page.goto("https://test.invalid/");
  const result = await page.evaluate(async () => {
    const entry = "/dist/browser.js";
    const {
      iterateSpeech,
      loadDataset,
      simulateLivingRoom,
    }: typeof import("../../dist/browser.js") = await import(entry);
    const { value: clip } = await iterateSpeech("fleurs-smoke", {
      language: "nl",
      limit: 1,
    }).next();
    if (!clip) throw Error("missing browser clip");
    let count = 0;
    for await (const frame of clip.frames()) count += frame.pcm.length;
    const room = await loadDataset("room-pair", { root: "/" });
    const bank = await loadDataset("living-room-ir");
    const captures = simulateLivingRoom([{ track: clip }], bank);
    return [
      captures.length,
      captures[0].pcm.length,
      clip.id,
      count,
      clip.reference,
      room.cases[0].tracks.length,
    ];
  });
  assert.deepEqual(result, [
    4,
    116479,
    "nl-10042455874761876908",
    103680,
    await readFile("data/fleurs-smoke/1.0.0/10042455874761876908.txt", "utf8"),
    2,
  ]);
  assert.equal(requests.filter((p) => p.endsWith(".wav")).length, 24);
  console.log(
    engine,
    "Browser import, filtering, replay and two microphones passed",
  );
} finally {
  await browser.close();
}
