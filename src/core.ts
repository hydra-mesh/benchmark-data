export type Split = "smoke" | "tuning" | "evaluation";
export type Language = "nl" | "en";
export interface FileInfo {
  channel?: string;
  path: string;
  sha256: string;
  bytes: number;
  startSample?: number;
  sampleRateHz?: number;
  samples?: number;
  channels?: number;
  bits?: number;
}
export interface Case {
  id: string;
  split: Split;
  language?: Language;
  inputs: FileInfo[];
  reference: FileInfo | null;
  origins: string[];
  segments?: number[];
  [key: string]: unknown;
}
export interface Manifest {
  schemaVersion: 1;
  id: string;
  version: string;
  task: string;
  source: string;
  revision: string;
  license: string;
  external?: boolean;
  cases: Case[];
  [key: string]: unknown;
}
export interface Entry {
  id: string;
  version: string;
  manifest: string;
}
export interface Options {
  /** Path to a trusted checkout in Node, or URL of a served collection in browsers. */
  root?: string;
  version?: string;
  manifestSha256?: string;
  language?: Language;
  split?: Split;
  caseId?: string;
  limit?: number;
  signal?: AbortSignal;
  /** Node only. Refuse network access. */
  offline?: boolean;
  /** Node only. Directory with authorized source files for local imports. */
  sourceDir?: string;
  /** Node only. Verified external files are cached outside the package. */
  cacheDir?: string;
  /** Node source download deadline per attempt, in milliseconds (default 600000). */
  downloadTimeoutMs?: number;
  /** Required to fetch the noncommercial ESC recordings. */
  nonCommercial?: boolean;
}
export function check(value: unknown, label: string): asserts value {
  if (!value) throw new Error(label);
}
const idPattern = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;
function validId(i: unknown) {
  return typeof i === "string" && idPattern.test(i);
}
export function safe(path: string) {
  check(
    typeof path === "string" && path.split("/").every(validId),
    "Unsafe path: " + path,
  );
  return path;
}
export const decode = (b: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true }).decode(b);
export async function hash(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function verify(f: FileInfo, b: Uint8Array) {
  check(
    b.length === f.bytes && (await hash(b)) === f.sha256,
    "Integrity failure: " + f.path,
  );
}
export const isAudio = (task: string) =>
  [
    "speech-transcription",
    "audio-fusion",
    "environmental-audio",
    "background-audio",
    "impulse-response",
  ].includes(task);

function metadata(m: Manifest, e: Entry, used: Map<string, Split>) {
  check(
    m.schemaVersion === 1 &&
      m.id === e.id &&
      m.version === e.version &&
      validId(m.task) &&
      [m.source, m.revision, m.license].every(
        (x) => typeof x === "string" && x.length > 0,
      ) &&
      typeof (m.external ?? false) === "boolean" &&
      Array.isArray(m.cases) &&
      m.cases.length,
    "Invalid manifest: " + e.manifest,
  );
  const cases = new Set<string>();
  const paths = new Map<string, string>();
  for (const c of m.cases) {
    const label = m.id + "/" + c.id;
    check(
      validId(c.id) && !cases.has(c.id),
      "Invalid or duplicate case: " + label,
    );
    cases.add(c.id);
    check(
      ["smoke", "tuning", "evaluation"].includes(c.split) &&
        Array.isArray(c.inputs) &&
        c.inputs.length &&
        Array.isArray(c.origins) &&
        c.origins.length &&
        c.origins.every(validId),
      "Invalid case: " + label,
    );
    for (const f of c.reference === null
      ? c.inputs
      : [...c.inputs, c.reference]) {
      safe(f.path);
      check(
        Number.isSafeInteger(f.bytes) &&
          f.bytes >= 0 &&
          typeof f.sha256 === "string" &&
          /^[a-f0-9]{64}$/.test(f.sha256),
        "Invalid file: " + label,
      );
      const identity = f.sha256 + ":" + f.bytes;
      check(
        !paths.has(f.path) || paths.get(f.path) === identity,
        "Conflicting file: " + f.path,
      );
      paths.set(f.path, identity);
    }
    for (const key of [...c.origins, ...c.inputs.map((f) => f.sha256)]) {
      check(
        !used.has(key) || used.get(key) === c.split,
        "Split overlap: " + key,
      );
      used.set(key, c.split);
    }
    if (!isAudio(m.task)) continue;
    const rate = m.task === "environmental-audio" ? 44100 : 16000;
    check(
      (rate === 44100 ||
        m.task === "background-audio" ||
        m.task === "impulse-response" ||
        c.language === "nl" ||
        c.language === "en") &&
        c.inputs.length === (m.task === "audio-fusion" ? 2 : 1),
      "Invalid audio case: " + label,
    );
    const starts = c.inputs.map((f) => f.startSample!);
    const ends = c.inputs.map((f) => {
      check(
        f.sampleRateHz === rate &&
          Number.isSafeInteger(f.startSample) &&
          f.startSample! >= 0 &&
          Number.isSafeInteger(f.samples) &&
          f.samples! > 0 &&
          (f.bits ?? 16) === 16 &&
          (f.channels ?? 1) === 1,
        "Invalid track: " + label,
      );
      return f.startSample! + f.samples!;
    });
    check(
      Math.min(...starts) === 0 && Math.max(...starts) < Math.min(...ends),
      "Invalid timeline: " + label,
    );
    if (c.segments)
      check(
        c.segments.length === c.origins.length &&
          c.segments.every((n) => Number.isSafeInteger(n) && n > 0) &&
          c.segments.reduce((a, b) => a + b, 0) === c.inputs[0].samples,
        "Invalid segments: " + label,
      );
  }
}

export interface RecordInfo {
  entry: Entry;
  manifest: Manifest;
  manifestSha256: string;
  prefix: string;
}
export type Read = (path: string) => Promise<Uint8Array>;
export async function inspect(read: Read) {
  const catalog = JSON.parse(decode(await read("catalog.json"))) as {
    schemaVersion: number;
    datasets: Entry[];
  };
  check(
    catalog.schemaVersion === 1 &&
      Array.isArray(catalog.datasets) &&
      catalog.datasets.length,
    "Invalid catalog",
  );
  const keys = new Set<string>(),
    used = new Map<string, Split>();

  for (const e of catalog.datasets) {
    const key = e.id + "@" + e.version;
    check(
      validId(e.id) && validId(e.version) && !keys.has(key),
      "Invalid or duplicate dataset: " + key,
    );
    keys.add(key);
    safe(e.manifest);
  }
  return Promise.all(
    catalog.datasets.map(async (e): Promise<RecordInfo> => {
      const bytes = await read(e.manifest);
      const manifest: Manifest = JSON.parse(decode(bytes));
      metadata(manifest, e, used);
      return {
        entry: e,
        manifest,
        manifestSha256: await hash(bytes),
        prefix: e.manifest.slice(0, e.manifest.lastIndexOf("/") + 1),
      };
    }),
  );
}

export interface Track {
  pcm: Float32Array;
  sampleRateHz: number;
  startSample: number;
}
export function audio(b: Uint8Array, f: FileInfo): Track {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u32 = (i: number) => v.getUint32(i, true),
    u16 = (i: number) => v.getUint16(i, true);
  const tag = (i: number) => String.fromCharCode(...b.subarray(i, i + 4));
  const error = "Invalid WAV: " + f.path;
  check(
    b.length >= 44 &&
      tag(0) === "RIFF" &&
      u32(4) === b.length - 8 &&
      tag(8) === "WAVE",
    error,
  );
  let fmt = false;
  for (let i = 12; i + 8 <= b.length;) {
    const n = u32(i + 4),
      p = i + 8;
    check(p + n <= b.length, error);
    if (tag(i) === "fmt ")
      fmt =
        n >= 16 &&
        u16(p) === 1 &&
        u16(p + 2) === 1 &&
        u32(p + 4) === f.sampleRateHz &&
        u32(p + 8) === 2 * f.sampleRateHz &&
        u16(p + 12) === 2 &&
        u16(p + 14) === 16;
    if (tag(i) === "data") {
      check(fmt && n === 2 * f.samples!, error);
      const pcm = new Float32Array(n / 2);
      for (let j = 0; j < pcm.length; j++)
        pcm[j] = v.getInt16(p + 2 * j, true) / 32768;
      return {
        pcm,
        sampleRateHz: f.sampleRateHz!,
        startSample: f.startSample!,
      };
    }
    i = p + n + (n % 2);
  }
  throw Error(error);
}

export interface AudioFrame {
  epoch: string;
  startSample: number;
  sampleRateHz: 16000;
  pcm: Float32Array;
}
export interface FrameOptions {
  epoch?: string;
  frameSamples?: number;
  fromSample?: number;
  signal?: AbortSignal;
}
/** Pull one mono track at a time. Preserve the final partial frame and absolute cursor. */
export async function* frames(
  track: Track,
  {
    epoch = "replay",
    frameSamples = 320,
    fromSample = track.startSample,
    signal,
  }: FrameOptions = {},
): AsyncGenerator<AudioFrame> {
  check(
    track.sampleRateHz === 16000 &&
      epoch.length &&
      Number.isSafeInteger(frameSamples) &&
      frameSamples > 0 &&
      Number.isSafeInteger(fromSample) &&
      fromSample >= track.startSample &&
      fromSample <= track.startSample + track.pcm.length,
    "Invalid replay parameters",
  );
  for (
    let i = fromSample - track.startSample;
    i < track.pcm.length;
    i += frameSamples
  ) {
    signal?.throwIfAborted();
    yield {
      epoch,
      startSample: track.startSample + i,
      sampleRateHz: 16000,
      pcm: track.pcm.slice(i, i + frameSamples),
    };
  }
}
export interface LoadedCase {
  id: string;
  language?: Language;
  split: Split;
  metadata: Case;
  inputs: Uint8Array[];
  tracks: Track[];
  reference: string | null;
}
export interface Dataset {
  manifest: Manifest;
  manifestSha256: string;
  cases: LoadedCase[];
}
export interface SpeechCase extends LoadedCase, Track {
  language: Language;
  sampleRateHz: 16000;
  frames: (options?: FrameOptions) => AsyncGenerator<AudioFrame>;
}
export function select(records: RecordInfo[], id: string, o: Options) {
  const record = records.find(
    (r) => r.entry.id === id && r.entry.version === (o.version ?? "1.0.0"),
  );
  check(record, "Unknown dataset: " + id + "@" + (o.version ?? "1.0.0"));
  check(
    o.manifestSha256 === undefined ||
      o.manifestSha256 === record.manifestSha256,
    "Manifest hash mismatch: " + id,
  );
  check(
    o.limit === undefined || (Number.isSafeInteger(o.limit) && o.limit > 0),
    "Invalid limit",
  );
  const cases = record.manifest.cases
    .filter(
      (c) =>
        (o.language === undefined || o.language === c.language) &&
        (o.split === undefined || o.split === c.split) &&
        (o.caseId === undefined || o.caseId === c.id),
    )
    .slice(0, o.limit);
  check(cases.length, "No matching cases: " + id);
  return { record, cases };
}
export async function load(
  record: RecordInfo,
  cases: Case[],
  read: Read,
  signal?: AbortSignal,
  verifyFile: (f: FileInfo, b: Uint8Array) => void | Promise<void> = verify,
): Promise<Dataset> {
  const { manifest, manifestSha256, prefix } = record;
  async function file(f: FileInfo) {
    signal?.throwIfAborted();
    const b = await read(prefix + f.path);
    await verifyFile(f, b);
    return b;
  }
  const result: LoadedCase[] = [];
  for (const c of cases) {
    const inputs = await Promise.all(c.inputs.map(file));
    const tracks = isAudio(manifest.task)
      ? inputs.map((b, i) => audio(b, c.inputs[i]))
      : [];
    const reference = c.reference ? decode(await file(c.reference)) : null;
    check(
      reference === null || (reference.trim() && !reference.includes("\0")),
      "Invalid reference: " + c.id,
    );
    result.push({
      id: c.id,
      language: c.language,
      split: c.split,
      metadata: c,
      inputs,
      tracks,
      reference,
    });
  }
  return { manifest, manifestSha256, cases: result };
}
export function speech(data: Dataset): SpeechCase[] {
  check(
    data.manifest.task === "speech-transcription",
    "Expected a speech-transcription dataset",
  );
  return data.cases.map((c) => ({
    ...c,
    ...c.tracks[0],
    language: c.language!,
    sampleRateHz: 16000 as const,
    frames: (options?: FrameOptions) =>
      frames(c.tracks[0], { epoch: c.id, ...options }),
  }));
}
