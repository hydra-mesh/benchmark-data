import { readRoom, scene, dice, noiseIds, speechIds } from "./session.js";
import {
  storageBytes,
  allocations,
  dictionaries,
  dictionaryURL,
} from "../fixtures.js";
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { check, hash, decode } from "../core.js";
import type { Options, Case } from "../core.js";
import { reader, download, packageRoot } from "../files.js";
import { wav, room, balanced, fleursWav } from "./audio.js";

interface Selection {
  ids: Record<string, string[]>;
  digests: Record<string, string>;
  partition: string;
  groups?: Record<string, string[]>;
}
interface Sources {
  ami: Record<string, string>;
  "mls-nl": Record<string, string>;
  "dnd-live": Record<
    string,
    import("../files.js").ByteRange & { url: string; sha: string }
  >;
  "dnd-originals": Record<string, { url: string; sha: string }>;
  "crd3-sessions": Record<string, string>;
  "fleurs-smoke": Selection;
  "fleurs-paired": Selection;
  "fleurs-dutch": Selection;
  "fleurs-balanced": { targetRms: number };
  "libri-readers": { sha256: string; ids: string[] };
  "crd3-sizing": Record<string, string>;
  "esc-room": Record<string, string>;
  "nl-scenes": Record<string, string>;
  "brand-actions": string;
  "clock-pair": number[];
  "room-pair": string[];
  "nl-facts": [string, string][];
  placement: {
    events: [number, number[], number][];
    devices: number[][];
    layout: object;
  };
}
interface Output {
  inputs: Buffer[];
  reference?: Buffer;
}
const FLEURS =
  "https://huggingface.co/datasets/google/fleurs/resolve/70bb2e84b976b7e960aa89f1c648e09c59f894dd/data/";
const LIB = "https://www.openslr.org/resources/12/dev-clean.tar.gz";
const CRD =
  "https://raw.githubusercontent.com/RevanthRameshkumar/CRD3/7fd4515eea411f0f9c5d0a03a8b6b8b2da464e81/data/cleaned%20data/";
const ESC =
  "https://raw.githubusercontent.com/karolpiczak/ESC-50/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6/audio/";

// Never unpack paths to disk. Drain skipped entries without retaining them.
async function archive(
  path: string,
  want: (name: string) => boolean,
  consume: (name: string, b: Buffer) => Promise<void>,
  signal?: AbortSignal,
) {
  const { extract } = await import("tar-stream");
  const tar = extract();
  const scan = async () => {
    for await (const entry of tar) {
      const name = basename(entry.header.name);
      const keep = entry.header.type === "file" && want(name);
      const chunks: Buffer[] = [];
      for await (const chunk of entry)
        if (keep) {
          check(Buffer.isBuffer(chunk), "Invalid archive chunk");
          chunks.push(chunk);
        }
      if (keep) await consume(name, Buffer.concat(chunks));
    }
  };
  await Promise.all([
    pipeline(createReadStream(path), createGunzip(), tar, { signal }),
    scan().catch((e) => {
      tar.destroy(e);
      throw e;
    }),
  ]);
}
async function fleurs(spec: Selection, cases: Case[], o: Options) {
  const clips = new Map<string, Output>();
  const selected = new Set(
    cases.flatMap((c) => c.origins.map((i) => i.replace(/^fleurs-/, ""))),
  );
  for (const [locale, ids] of Object.entries(spec.ids)) {
    const wanted = new Set(ids.filter((i) => selected.has(i)));
    if (!wanted.size) continue;
    const get = (part: string) =>
      download(
        FLEURS + locale + "/" + part,
        spec.digests[locale + "-" + basename(part)],
        o,
      );
    const tsv = await readFile(await get(spec.partition + ".tsv"), "utf8");
    const rows = new Map(
      tsv.split(/\r?\n/).map((line) => {
        const r = line.split("\t");
        return [r[1], r];
      }),
    );
    const path = await get("audio/" + spec.partition + ".tar.gz");
    await archive(
      path,
      (n) => n.endsWith(".wav") && wanted.has(n.slice(0, -4)),
      async (name, b) => {
        const i = name.slice(0, -4),
          r = rows.get(name);
        const audio = fleursWav(b);
        check(r && +r[5] === (audio.length - 44) / 2, "Bad FLEURS row: " + i);
        const upstream = cases.find(
          (c) => c.origins.length === 1 && c.origins[0] === "fleurs-" + i,
        )?.upstream as
          | { sourceSha256: string; prompt: string; genderLabel: string }
          | undefined;
        if (upstream)
          check(
            upstream.sourceSha256 === (await hash(b)) &&
              r[0] === upstream.prompt &&
              r[6] === upstream.genderLabel,
            "Source metadata mismatch: " + i,
          );
        clips.set(i, { inputs: [audio], reference: Buffer.from(r[2]) });
      },
      o.signal,
    );
  }
  return cases.map((c) => {
    const parts = c.origins.map((key) => {
      const p = clips.get(key.replace(/^fleurs-/, ""));
      check(p, "Missing clip: " + key);
      return p;
    });
    if (parts.length === 1) return parts[0];
    const pcm = Buffer.concat(parts.map((p) => p.inputs[0].subarray(44)));
    const data = wav(pcm.length / 2, (i) => pcm.readInt16LE(2 * i));
    return {
      inputs: [data],
      reference: Buffer.from(parts.map((p) => decode(p.reference!)).join(" ")),
    };
  });
}
async function libri(
  spec: Sources["libri-readers"],
  cases: Case[],
  o: Options,
) {
  const path = await download(LIB, spec.sha256, o);
  const { FLACDecoder } = await import("@wasm-audio-decoders/flac");
  const decoder = new FLACDecoder();
  const selected = new Map(cases.map((c) => [c.id, c]));
  const clips = new Map<string, Buffer>(),
    refs = new Map<string, Buffer>();
  await decoder.ready;
  try {
    await archive(
      path,
      (n) =>
        n.endsWith(".trans.txt") ||
        (n.endsWith(".flac") && selected.has(n.slice(0, -5))),
      async (name, b) => {
        if (name.endsWith(".trans.txt")) {
          for (const line of decode(b).split(/\r?\n/)) {
            const pos = line.indexOf(" "),
              i = line.slice(0, pos);
            if (selected.has(i)) refs.set(i, Buffer.from(line.slice(pos + 1)));
          }
        } else {
          const id = name.slice(0, -5);
          check(
            (await hash(b)) === selected.get(id)?.sourceSha256,
            "Invalid FLAC: " + id,
          );
          const result = await decoder.decodeFile(b);
          check(
            result.bitDepth === 16 &&
              result.sampleRate === 16000 &&
              result.channelData.length === 1 &&
              !result.errors.length,
            "FLAC decode failed: " + id,
          );
          // Invert the pinned FLAC decoder’s signed 16-bit scale before PCM serialization.
          clips.set(
            id,
            wav(result.samplesDecoded, (i) => result.channelData[0][i] * 32767),
          );
        }
      },
      o.signal,
    );
  } finally {
    decoder.free();
  }
  return cases.map(({ id }) => {
    const b = clips.get(id),
      reference = refs.get(id);
    check(b && reference, "Missing LibriSpeech clip: " + id);
    return { inputs: [b], reference };
  });
}

// Reproduce the original JSON whitespace and key order used by v1 byte pins.
function json(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(json).join(", ") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ": " + json(v))
        .join(", ") +
      "}"
    );
  return JSON.stringify(value);
}
async function local(o: Options, name: string, digest: string) {
  check(o.sourceDir, "Provide sourceDir with authorized local files: " + name);
  const b = await reader(o.sourceDir, o.signal)(name);
  check((await hash(b)) === digest, "Unexpected source: " + name);
  return decode(b);
}
async function scenes(spec: Sources["nl-scenes"], o: Options) {
  const out = new Map<string, Output>();
  for (const [name, digest] of Object.entries(spec)) {
    const text = await local(o, name, digest);
    // These pinned literals contain no escaped quotes. Do not execute supplied JS.
    const strings = (s: string) =>
      Array.from(s.matchAll(/'([^']*)'/g), (m) => m[1]);
    if (name === "cases.mjs") {
      for (const [, id, t, facts] of text.matchAll(
        /id: '(\w+)',\s+transcript:\s+'([^']+)',\s+facts: (\[.*?\])/g,
      ))
        out.set(id, {
          inputs: [Buffer.from(t)],
          reference: Buffer.from(json(strings(facts))),
        });
    } else {
      const t = strings(text.split("].join")[0]).join(" ");
      const targets = Object.fromEntries(
        Array.from(text.matchAll(/  (compact|full): (\[.*?\])/g), (m) => [
          m[1],
          strings(m[2]),
        ]),
      );
      out.set("detail", {
        inputs: [Buffer.from(t)],
        reference: Buffer.from(json(targets)),
      });
    }
  }
  return out;
}

export async function render(
  id: string,
  cases: Case[],
  o: Options,
  parent: (id: string, cases: string[]) => Promise<Output[]>,
  version: string,
): Promise<Output[]> {
  const s: Sources = JSON.parse(
    decode(await reader(packageRoot)("sources.json")),
  );
  if (id === "fleurs-smoke" || id === "fleurs-dutch" || id === "fleurs-paired")
    return fleurs(s[id], cases, o);
  if (id === "words-nl" || id === "words-en") {
    const lang = id === "words-nl" ? "nl" : "en";
    const source = await download(
      dictionaryURL(lang),
      dictionaries[lang].sha256,
      o,
    );
    return [{ inputs: [await readFile(source)] }];
  }
  if (id === "storage-boundary")
    return cases.map((c) => {
      const n = c.inputs[0].bytes;
      return {
        inputs: [storageBytes(n)],
        reference: Buffer.from(
          c.requiresRandomAccess || n > 262144 ? "opfs" : "indexeddb",
        ),
      };
    });
  if (id === "worker-shares")
    return cases.map((c) => {
      const { total, weights, expected } =
        allocations[Number(c.id.split("-")[1])];
      return {
        inputs: [Buffer.from(JSON.stringify({ total, weights }))],
        reference: Buffer.from(JSON.stringify(expected)),
      };
    });
  if (id === "fleurs-room") {
    const beds = await parent("tabletop-noise", noiseIds);
    const result: Output[] = [];
    for (const c of cases) {
      const rows = await parent(
        "fleurs-smoke",
        c.origins
          .filter((n) => n.startsWith("fleurs-"))
          .map((n) => n.replace("fleurs-", c.language + "-")),
      );
      result.push(
        readRoom(
          rows,
          beds.map((b) => b.inputs[0]),
          c.id.endsWith("-busy"),
        ),
      );
    }
    return result;
  }
  if (id === "tabletop-room" || id === "tabletop-variants") {
    const rows = await parent("tabletop-lines", speechIds);
    const beds = await parent("tabletop-noise", noiseIds);
    return cases.map((c) =>
      scene(
        c.id,
        rows.map((r) => r.inputs[0]),
        beds.map((r) => r.inputs[0]),
      ),
    );
  }
  if (
    id === "tabletop-noise" ||
    id === "tabletop-lines" ||
    id === "tabletop-notes" ||
    (id === "brand-actions" && version === "1.1.0")
  ) {
    // These are the frozen source masters. Replaying a room never fetches voices.
    const read = reader(packageRoot, o.signal);
    const dir = "data/" + id + "/" + version + "/";
    return Promise.all(
      cases.map(async (c) => ({
        inputs:
          c.id === "dice"
            ? [dice()]
            : await Promise.all(c.inputs.map((f) => read(dir + f.path))),
        reference: c.reference ? await read(dir + c.reference.path) : undefined,
      })),
    );
  }
  if (["mls-nl", "mls-nl-4626", "mls-nl-3991"].includes(id))
    return (await import("./mls.js")).mls(cases, s["mls-nl"], o, archive);
  if (["ami-array", "ami-headsets", "ami-meetings"].includes(id))
    return (await import("./meetings.js")).meetings(cases, s.ami, o);
  if (id === "living-room-ir")
    return (await import("./impulses.js")).impulses(cases, o);
  if (id === "dnd-living-room" || id === "tabletop-living-room")
    return (await import("./lounge.js")).lounge(id, cases, parent);
  if (id === "libri-readers") return libri(s[id], cases, o);
  if (id === "fleurs-balanced") {
    const groups = await parent(
      "fleurs-paired",
      cases.map((c) => c.id),
    );
    return cases.map((c, i) => ({
      inputs: [balanced(groups[i].inputs[0], c.segments!, s[id].targetRms)],
      reference: groups[i].reference,
    }));
  }
  if (id === "room-pair") {
    const [a, b] = await parent(
      "fleurs-smoke",
      s[id].map((i) => "nl-" + i),
    );
    return [{ inputs: room(a.inputs[0], b.inputs[0]) }];
  }
  const actions =
    id === "brand-actions"
      ? JSON.parse(await local(o, "corpus.json", s[id]))
      : null;
  const facts = id === "nl-scenes" ? await scenes(s[id], o) : null;
  const results: Output[] = [];
  for (const c of cases) {
    o.signal?.throwIfAborted();
    const i = Number(c.id.split("-").at(-1));
    switch (id) {
      case "clock-pair":
        results.push({
          inputs: s[id].map((p) =>
            wav(2560, (j) => Math.abs((j % p) - p / 2) * (32768 / p) - 8192),
          ),
        });
        break;
      case "silence":
        results.push({ inputs: [wav(192000, () => 0)] });
        break;
      case "brand-actions":
        results.push({ inputs: [Buffer.from(json(actions[i]))] });
        break;
      case "nl-scenes": {
        const row = facts!.get(c.id);
        check(row, "Missing scene: " + c.id);
        results.push(row);
        break;
      }
      case "nl-facts": {
        const [q, a] = s[id][i];
        results.push({ inputs: [Buffer.from(q)], reference: Buffer.from(a) });
        break;
      }
      case "placement": {
        const spec = s[id],
          [tokens, devices, expected] = spec.events[i];
        const scenario = {
          tokens,
          devices: devices.map((d) => spec.devices[d]),
          layout: spec.layout,
          extraReserveMiB: 800,
        };
        results.push({
          inputs: [Buffer.from(json(scenario))],
          reference: Buffer.from(String(expected)),
        });
        break;
      }
      case "device-arrays": {
        const inputs =
          c.id === "affine"
            ? [Buffer.alloc(4096 * 4)]
            : [17, 19].map((m) => {
                check(i === 96 || i === 128, "Bad matrix dimension");
                const b = Buffer.alloc(i * i * 8);
                for (let j = 0; j < i * i; j++)
                  b.writeDoubleLE((j % m) / m, j * 8);
                return b;
              });
        results.push({ inputs });
        break;
      }
      case "peer-frames": {
        check(
          Number.isSafeInteger(i) && i >= 5 && i <= 131072,
          "Bad frame length",
        );
        const b = Buffer.alloc(i);
        b[0] = Number(c.kind);
        b.writeUInt32BE(1, 1);
        for (let j = b[0] === 4 ? 13 : 5; j < i; j++)
          b[j] = (31 * j + 17) % 256;
        results.push({ inputs: [b] });
        break;
      }
      case "dnd-originals": {
        results.push({
          inputs: [
            await readFile(await originalPath(c, o), { signal: o.signal }),
          ],
        });
        break;
      }
      case "dnd-long":
      case "dnd-live": {
        const spec = s["dnd-live"][c.id];
        const { playWav } = await import("./actual-play.js");
        const input = await readFile(
          await download(spec.url, spec.sha, o, spec),
        );
        results.push({
          inputs: [await playWav(input, id === "dnd-long" ? 1800 : 120)],
        });
        break;
      }
      case "crd3-sessions": {
        const { transcript } = await import("./actual-play.js");
        check(/^C[12]E[0-9]{3}$/.test(c.id), "Invalid CRD3 session");
        const input = await readFile(
          await download(CRD + c.id + ".json", s[id][c.id], o),
        );
        results.push({ inputs: [transcript(input)] });
        break;
      }
      case "crd3-sizing": {
        const path = await download(CRD + c.id + ".json", s[id][c.id], o);
        const turns: { UTTERANCES: string[] }[] = JSON.parse(
          await readFile(path, "utf8"),
        ).TURNS;
        const text = turns
          .flatMap((t) => t.UTTERANCES)
          .join(" ")
          .replace(/\[[^\]]*\]/gu, " ")
          .replace(/\s+/gu, " ")
          .trim();
        results.push({ inputs: [Buffer.from(text)] });
        break;
      }
      case "esc-room": {
        check(o.nonCommercial, "ESC-50 requires nonCommercial: true");
        const f = c.id + ".wav";
        results.push({
          inputs: [await readFile(await download(ESC + f, s[id][f], o))],
        });
        break;
      }
      default:
        throw Error("No recipe for " + id);
    }
  }
  return results;
}

export async function originalPath(c: Case, o: Options) {
  const sources: Sources = JSON.parse(
    decode(await reader(packageRoot)("sources.json")),
  );
  const spec = sources["dnd-originals"][c.id];
  check(spec && spec.sha === c.inputs[0].sha256, "Unknown session recording");
  return download(spec.url, spec.sha, o);
}
