import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname } from "node:path/posix";
import { listDatasets } from "@hydra-mesh/benchmark-data";
import type { Manifest } from "@hydra-mesh/benchmark-data";

test("package contains all embedded fixtures and no locally prepared files", async () => {
  const expected = new Set<string>();
  for (const e of await listDatasets()) {
    expected.add(e.manifest);
    const m: Manifest = JSON.parse(readFileSync(e.manifest, "utf8"));
    if (!m.external)
      for (const c of m.cases)
        for (const f of [...c.inputs, c.reference]) {
          if (f) expected.add(dirname(e.manifest) + "/" + f.path);
        }
  }
  const [pack] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--dry-run", "--ignore-scripts"], {
      encoding: "utf8",
    }),
  );
  const files: string[] = pack.files.map((file: { path: string }) => file.path);
  assert.deepEqual(
    new Set(files.filter((f) => f.startsWith("data/"))),
    expected,
  );
  for (const path of [
    "LICENSE",
    "licenses/brand.txt",
    "licenses/CMUdict.txt",
    "licenses/OpenTaal.txt",
    "dist/index.d.ts",
    "dist/index.js",
    "dist/browser.js",
    "catalog.json",
    "sources.json",
  ])
    assert.ok(files.includes(path), path);
});
