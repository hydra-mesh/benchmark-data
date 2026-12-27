import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cwd = mkdtempSync(join(tmpdir(), "hydra-consumer-"));
function run(cmd: string, ...args: string[]) {
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
}
try {
  const [{ filename }] = JSON.parse(
    execFileSync(
      "npm",
      ["pack", "--ignore-scripts", "--json", "--pack-destination", cwd],
      { encoding: "utf8" },
    ),
  );
  writeFileSync(
    join(cwd, "package.json"),
    JSON.stringify({ private: true, type: "module" }),
  );
  run(
    "npm",
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "./" + filename,
  );
  writeFileSync(
    join(cwd, "app.mts"),
    `
import { loadSpeech, validateCollection } from "@hydra-mesh/benchmark-data";
import * as browser from "@hydra-mesh/benchmark-data/browser";
const [clip] = await loadSpeech({language:"nl",limit:1,offline:true});
const pcm: Float32Array = clip.pcm;
if (!pcm.length || !clip.reference || clip.sampleRateHz !== 16000) throw Error("Invalid speech");
if (typeof browser.loadSpeech !== "function" || "prepareDataset" in browser) throw Error("Browser API");
await validateCollection();
`,
  );
  run(
    process.execPath,
    resolve("node_modules/typescript/bin/tsc"),
    "--noEmit",
    "--strict",
    "--module",
    "nodenext",
    "--target",
    "es2022",
    "app.mts",
  );
  run(process.execPath, "app.mts");
  run(
    process.execPath,
    "--conditions=browser",
    "--input-type=module",
    "-e",
    `
import * as api from "@hydra-mesh/benchmark-data";
import * as browser from "@hydra-mesh/benchmark-data/browser";
if (api !== browser) throw Error("Wrong browser export");
`,
  );
  if (process.env.HYDRA_PACK_DIR)
    copyFileSync(
      join(cwd, filename),
      join(process.env.HYDRA_PACK_DIR, filename),
    );
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
