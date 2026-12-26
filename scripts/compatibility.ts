import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import * as ts from "typescript/sync";
import assert from "node:assert/strict";

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" }).trim();
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const stable = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
assert.ok(stable.test("v" + version), "Expected a stable semantic version");
const tags = git("tag", "--sort=-version:refname")
  .split("\n")
  .filter((t) => stable.test(t));
const tag = tags.find((t) => t.split(".")[0] === "v" + version.split(".")[0]);
const baseline =
  tag ??
  (version.startsWith("1.")
    ? "0e7a8d551a15e9a003eef86eae23bc798fa8d427"
    : "HEAD");
if (process.argv.includes("--release")) {
  const proposed = "v" + version;
  assert.equal(git("log", "-1", "--format=%s"), "Release " + proposed);
  assert.equal(tags.includes(proposed), false, "Version already released");
  if (tags.length)
    assert.equal(
      [tags[0], proposed].sort((a, b) =>
        a.localeCompare(b, "en", { numeric: true }),
      )[1],
      proposed,
      "Version must increase",
    );
}
const api = new ts.API();
const dir = mkdtempSync(resolve(".compat-"));
try {
  for (const path of git(
    "ls-tree",
    "-r",
    "--name-only",
    baseline,
    "dist",
  ).split("\n")) {
    if (!path.endsWith(".d.ts")) continue;
    const target = join(dir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, git("show", baseline + ":" + path));
  }
  const options: ts.RawCompilerOptions = {
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    noEmit: true,
    types: [],
  };
  const roots = ["index", "browser"].map((name) =>
    join(dir, "dist", name + ".d.ts"),
  );
  const program = api.createProgram(roots, options);
  const checker = program.getProject().checker;
  for (const path of roots) {
    const source = program.getSourceFile(path)!;
    const name = path === roots[0] ? "index" : "browser";
    const specifier =
      "@hydra-mesh/benchmark-data" + (name === "index" ? "" : "/browser");
    const lines = [
      `import * as old from "./dist/${name}.js";`,
      `import * as current from "${specifier}";`,
      "type Compatible<A,B extends A> = B;",
      "type Values = Compatible<typeof old,typeof current>;",
    ];
    for (const item of checker.getExportsOfModule(
      checker.getSymbolAtLocation(source)!,
    )) {
      const symbol =
        item.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(item)
          : item;
      if (!(symbol.flags & ts.SymbolFlags.Type)) continue;
      const n = item.name;
      lines.push(
        `type Output_${n}=Compatible<old.${n},current.${n}>;`,
        `type Input_${n}=Compatible<current.${n},old.${n}>;`,
      );
    }
    // Import through the repository's own exports map.
    const test = join(dir, name + ".mts");
    writeFileSync(test, lines.join("\n"));
  }
  const files = roots.map((_, i) => join(dir, i ? "browser.mts" : "index.mts"));
  const check = api.createProgram(files, options);
  const diagnostics = [
    ...check.getProgramDiagnostics(),
    ...check.getGlobalDiagnostics(),
    ...check.getSyntacticDiagnostics(),
    ...check.getSemanticDiagnostics(),
  ];
  if (diagnostics.length) throw Error(ts.formatDiagnostics(diagnostics, check));
  console.log("Public TypeScript exports compatible with " + baseline);
} finally {
  api.close();
  rmSync(dir, { recursive: true, force: true });
}
