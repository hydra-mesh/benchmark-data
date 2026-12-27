import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import { listDatasets, type Manifest } from "@hydra-mesh/benchmark-data";

const python = execFileSync(
  "git",
  ["ls-files", "-z", "--", "*.py", "*.pyw", "*.pyi", "*.pyc"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter((path) => path && !path.startsWith("data/"));
assert.deepEqual(python, [], "Use TypeScript for project code and scripts.");

const read = (file: string) => readFileSync(file, "utf8");
const modules = readdirSync("src", {
  recursive: true,
  withFileTypes: true,
}).filter((entry) => entry.isFile() && entry.name.endsWith(".ts"));
const expected = modules.flatMap((entry) =>
  [".js", ".d.ts"].map((ext) =>
    resolve(
      "dist",
      relative("src", entry.parentPath),
      entry.name.slice(0, -3) + ext,
    ),
  ),
);
const built = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => resolve(entry.parentPath, entry.name));
assert.deepEqual(
  built.sort(),
  expected.sort(),
  "Missing or stale build outputs",
);

const guide = read("data/README.md");
let embedded = 0,
  external = 0;
const entries = await listDatasets();
for (const { manifest } of entries) {
  const m: Manifest = JSON.parse(read(manifest));
  const sizes = new Map<string, number>();
  for (const c of m.cases)
    for (const f of [...c.inputs, c.reference])
      if (f) sizes.set(f.path, f.bytes);
  const bytes = [...sizes.values()].reduce((a, b) => a + b, 0);
  const count = m.cases.length;
  if (m.external) external += count;
  else embedded += count;
  assert.ok(
    guide.includes(
      "](./" + manifest.slice(5) + ") |" + count + "|" + bytes + "|",
    ),
    "Update data/README.md for " + manifest,
  );
}
assert.equal(
  guide.match(/^\| \[.*?manifest\.json\)/gm)?.length,
  entries.length,
);
assert.ok(
  guide.includes(`${embedded} gevallen in Git en ${external} lokaal`),
  "Update collection totals",
);

for (const file of [
  "README.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "examples/README.md",
  "data/README.md",
  "schemas/README.md",
  "src/README.md",
  "inventory/README.md",
]) {
  for (const [, url] of read(file).matchAll(/\]\(([^ )]+)\)/g)) {
    if (/^(https?:|#)/.test(url)) continue;
    assert.ok(
      existsSync(resolve(dirname(file), url.split("#")[0])),
      file + ": " + url,
    );
  }
}
