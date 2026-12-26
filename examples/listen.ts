import { loadDataset } from "@hydra-mesh/benchmark-data";
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

// Inline only local code and raw PCM, never corpus strings as executable HTML.
const scenes: string[][] = [];
for (const key of ["tko-01", "quiet", "busy"]) {
  const real = key === "tko-01",
    id = real ? "dnd-living-room" : "tabletop-living-room";
  const clips: string[] = [];
  const encode = (wav: Uint8Array) =>
    Buffer.from(
      wav.subarray(
        44 + (real ? 15 * 32000 : 0),
        real ? 44 + 30 * 32000 : undefined,
      ),
    ).toString("base64");
  for (const suffix of ["near", "back"]) {
    const {
      cases: [c],
    } = await loadDataset(id, { caseId: key + "-" + suffix });
    clips.push(...c.inputs.map(encode));
  }
  if (real)
    clips.push(
      encode(
        (await loadDataset("dnd-live", { caseId: key })).cases[0].inputs[0],
      ),
    );
  scenes.push(clips);
}
const source = (name: string) =>
  readFileSync(new URL(name, import.meta.url), "utf8");
const js = stripTypeScriptTypes(source("player.ts"));
const page = source("player.html").replace(
  "/*PLAYER*/",
  () => "const scenes=" + JSON.stringify(scenes) + ";\n" + js,
);
writeFileSync(process.argv[2] ?? "living-room.html", page);
