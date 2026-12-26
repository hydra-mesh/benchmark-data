import { blocks } from "./blocks.js";
import { words } from "./fixtures.js";
import { check, inspect, load, select, speech } from "./core.js";
import type { Options, RecordInfo, Case, FileInfo } from "./core.js";
import {
  cacheRoot,
  existing,
  packageRoot,
  reader,
  store,
  verifyNode,
} from "./files.js";
export type {
  AudioFrame,
  Case,
  Dataset,
  Entry,
  FileInfo,
  FrameOptions,
  Language,
  LoadedCase,
  Manifest,
  Options,
  SpeechCase,
  Split,
  Track,
} from "./core.js";
export { frames, decode } from "./core.js";

const files = (c: Case) =>
  c.reference ? [...c.inputs, c.reference] : c.inputs;
const cached = (f: FileInfo) => "files/" + f.sha256;

type Mode = "load" | "prepare" | "rebuild" | "validate";
async function resolveCases(
  records: RecordInfo[],
  r: RecordInfo,
  cases: Case[],
  o: Options,
  mode: Mode,
) {
  const { manifest: m, prefix } = r;
  const root = o.root ?? packageRoot;
  const localOnly = m.id === "nl-scenes" || m.id === "brand-actions";
  const paths = new Map<string, Uint8Array>();
  const needed: Case[] = [];
  for (const c of cases) {
    let absent = false;
    for (const f of files(c)) {
      const path = prefix + f.path;
      let b = await existing(root, path, o.signal);
      if (b && mode === "rebuild") verifyNode(f, b);
      else if (!b && (mode === "validate" || (!m.external && mode === "load")))
        throw Error("Missing file: " + path);
      else if (
        !b &&
        mode !== "rebuild" &&
        !localOnly &&
        m.id !== "dnd-originals"
      ) {
        b = await existing(cacheRoot(o), cached(f), o.signal);
      }
      if (b) paths.set(path, b);
      else absent = true;
    }
    if (absent || mode === "rebuild") needed.push(c);
  }
  if (needed.length) {
    check(
      m.version === "1.0.0" ||
        (m.id === "brand-actions" && m.version === "1.1.0"),
      "No recipe for " + m.version,
    );
    const { render } = await import("./recipes/index.js");
    const rows = await render(
      m.id,
      needed,
      o,
      async (id, ids) => {
        const parent = records.find(
          (p) => p.entry.id === id && p.entry.version === m.version,
        );
        check(parent, "Missing parent dataset: " + id);
        const members = ids.map((key) => {
          const c = parent.manifest.cases.find((c) => c.id === key);
          check(c, "Missing parent " + key);
          return c;
        });
        const data = await resolveCases(
          records,
          parent,
          members,
          o,
          mode === "load" ? "load" : "prepare",
        );
        return data.cases.map((c) => ({
          inputs: c.inputs.map((b) => Buffer.from(b)),
          reference:
            c.reference === null ? undefined : Buffer.from(c.reference),
        }));
      },
      m.version,
    );
    check(rows.length === needed.length, "Unexpected generated case count");
    for (const [i, c] of needed.entries()) {
      const row = rows[i];
      check(
        row.inputs.length === c.inputs.length &&
          !!row.reference === !!c.reference,
        "Unexpected outputs: " + c.id,
      );
      const output = row.reference
        ? [...row.inputs, row.reference]
        : row.inputs;
      for (const [j, f] of files(c).entries()) {
        const b = output[j];

        paths.set(prefix + f.path, b);
        if (mode === "load" && !localOnly && m.id !== "dnd-originals")
          await store(cacheRoot(o), cached(f), f, b);
      }
    }
  }
  const data = await load(
    r,
    cases,
    async (p) => paths.get(p)!,
    o.signal,
    verifyNode,
  );
  if (mode === "prepare" || mode === "rebuild") {
    for (const c of cases)
      for (const f of files(c)) {
        const path = prefix + f.path;
        if (!(await existing(root, path, o.signal)))
          await store(root, path, f, paths.get(path)!);
      }
  }
  return data;
}
async function records(o: Options) {
  return inspect(reader(o.root ?? packageRoot, o.signal));
}
export async function listDatasets(options: Options = {}) {
  return (await records(options)).map((r) => r.entry);
}
async function get(id: string, o: Options, mode: Mode, speechOnly = false) {
  const all = await records(o);
  const { record, cases } = select(all, id, o);
  if (speechOnly)
    check(
      record.manifest.task === "speech-transcription",
      "Expected a speech-transcription dataset",
    );
  return resolveCases(all, record, cases, o, mode);
}
/** Read verified inputs, fetching missing external data into a user cache on demand. */
export async function loadDataset(id: string, options: Options = {}) {
  return get(id, options, "load");
}
/** Return mono speech with literal references and replayable frames. */
export async function loadSpeech(
  idOrOptions: string | Options = "fleurs-smoke",
  options: Options = {},
) {
  const id = typeof idOrOptions === "string" ? idOrOptions : "fleurs-smoke";
  const o = typeof idOrOptions === "string" ? options : idOrOptions;
  return speech(await get(id, o, "load", true));
}
/** Fetch and release one case at a time for long benchmarks. */
export async function* iterateSpeech(id: string, options: Options = {}) {
  const all = await records(options);
  const { record, cases } = select(all, id, options);
  check(
    record.manifest.task === "speech-transcription",
    "Expected a speech-transcription dataset",
  );
  for (const c of cases) {
    options.signal?.throwIfAborted();
    yield speech(await resolveCases(all, record, [c], options, "load"))[0];
  }
}
/** Materialize selected files beside their manifest in a checkout. */
export async function prepareDataset(
  id: string,
  options: Options & { rebuild?: boolean } = {},
) {
  return get(id, options, options.rebuild ? "rebuild" : "prepare");
}
/** Require all selected files locally. No cache or downloads. */
export async function validateDataset(id: string, options: Options = {}) {
  return get(id, options, "validate");
}
export async function validateCollection(
  options: Pick<Options, "root" | "signal"> = {},
) {
  const all = await records(options);
  for (const r of all)
    if (!r.manifest.external)
      await resolveCases(all, r, r.manifest.cases, options, "validate");
  return all.map(({ entry, manifest, manifestSha256 }) => ({
    ...entry,
    manifestSha256,
    count: manifest.cases.length,
    external: !!manifest.external,
  }));
}

/** Complete pinned headword list. CMUdict variants share one headword. */
export async function loadWords(
  language: "nl" | "en",
  options: Options = {},
): Promise<string[]> {
  const {
    cases: [c],
  } = await loadDataset("words-" + language, options);
  const list = words(language, c.inputs[0]);
  check(list.length === c.metadata.wordCount, "Word count mismatch");
  return list;
}

export {
  addNoise,
  renderTable,
  diceRoll,
  seats,
  microphones,
  tabletop,
  schedule,
  variants,
} from "./table.js";
export type { TableSource, Position, Variant } from "./table.js";

/** Verified, read-only path to a full MP3. The cached path need not have an extension. */
export async function recordingPath(caseId: string, options: Options = {}) {
  const {
    record,
    cases: [c],
  } = select(await records(options), "dnd-originals", { ...options, caseId });
  const { verifiedPath } = await import("./files.js");
  const local = await verifiedPath(
    options.root ?? packageRoot,
    record.prefix + c.inputs[0].path,
    c.inputs[0],
    options.signal,
  );
  if (local) return local;
  const { originalPath } = await import("./recipes/index.js");
  return originalPath(c, options);
}

export {
  livingRoomDevices,
  captureProfiles,
  livingRoomBlocks,
  simulateLivingRoom,
} from "./living-room.js";
export type {
  Device,
  RoomInput,
  Capture,
  ResponseBank,
} from "./living-room.js";
export { cacheInfo, pruneCache } from "./cache.js";

/** Replay prepared canonical speech WAVs in at most 65536-sample blocks. No network access. */
export async function* iterateSpeechBlocks(id: string, options: Options = {}) {
  const { record, cases } = select(await records(options), id, options);
  check(
    record.manifest.task === "speech-transcription",
    "Expected a speech-transcription dataset",
  );
  for (const c of cases) {
    const f = c.inputs[0];
    yield* blocks(
      options.root ?? packageRoot,
      record.prefix + f.path,
      f,
      c.id,
      options.signal,
    );
  }
}
