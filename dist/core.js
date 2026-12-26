export function check(value, label) {
    if (!value)
        throw new Error(label);
}
const idPattern = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;
function validId(i) {
    return typeof i === "string" && idPattern.test(i);
}
export function safe(path) {
    check(typeof path === "string" && path.split("/").every(validId), "Unsafe path: " + path);
    return path;
}
export const decode = (b) => new TextDecoder("utf-8", { fatal: true }).decode(b);
export async function hash(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
    return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
}
export async function verify(f, b) {
    check(b.length === f.bytes && (await hash(b)) === f.sha256, "Integrity failure: " + f.path);
}
export const isAudio = (task) => [
    "speech-transcription",
    "audio-fusion",
    "environmental-audio",
    "background-audio",
    "impulse-response",
].includes(task);
function metadata(m, e, used) {
    check(m.schemaVersion === 1 &&
        m.id === e.id &&
        m.version === e.version &&
        validId(m.task) &&
        [m.source, m.revision, m.license].every((x) => typeof x === "string" && x.length > 0) &&
        typeof (m.external ?? false) === "boolean" &&
        Array.isArray(m.cases) &&
        m.cases.length, "Invalid manifest: " + e.manifest);
    const cases = new Set();
    const paths = new Map();
    for (const c of m.cases) {
        const label = m.id + "/" + c.id;
        check(validId(c.id) && !cases.has(c.id), "Invalid or duplicate case: " + label);
        cases.add(c.id);
        check(["smoke", "tuning", "evaluation"].includes(c.split) &&
            Array.isArray(c.inputs) &&
            c.inputs.length &&
            Array.isArray(c.origins) &&
            c.origins.length &&
            c.origins.every(validId), "Invalid case: " + label);
        for (const f of c.reference === null
            ? c.inputs
            : [...c.inputs, c.reference]) {
            safe(f.path);
            check(Number.isSafeInteger(f.bytes) &&
                f.bytes >= 0 &&
                typeof f.sha256 === "string" &&
                /^[a-f0-9]{64}$/.test(f.sha256), "Invalid file: " + label);
            const identity = f.sha256 + ":" + f.bytes;
            check(!paths.has(f.path) || paths.get(f.path) === identity, "Conflicting file: " + f.path);
            paths.set(f.path, identity);
        }
        for (const key of [...c.origins, ...c.inputs.map((f) => f.sha256)]) {
            check(!used.has(key) || used.get(key) === c.split, "Split overlap: " + key);
            used.set(key, c.split);
        }
        if (!isAudio(m.task))
            continue;
        const rate = m.task === "environmental-audio" ? 44100 : 16000;
        check((rate === 44100 ||
            m.task === "background-audio" ||
            m.task === "impulse-response" ||
            c.language === "nl" ||
            c.language === "en") &&
            c.inputs.length === (m.task === "audio-fusion" ? 2 : 1), "Invalid audio case: " + label);
        const starts = c.inputs.map((f) => f.startSample);
        const ends = c.inputs.map((f) => {
            check(f.sampleRateHz === rate &&
                Number.isSafeInteger(f.startSample) &&
                f.startSample >= 0 &&
                Number.isSafeInteger(f.samples) &&
                f.samples > 0 &&
                (f.bits ?? 16) === 16 &&
                (f.channels ?? 1) === 1, "Invalid track: " + label);
            return f.startSample + f.samples;
        });
        check(Math.min(...starts) === 0 && Math.max(...starts) < Math.min(...ends), "Invalid timeline: " + label);
        if (c.segments)
            check(c.segments.length === c.origins.length &&
                c.segments.every((n) => Number.isSafeInteger(n) && n > 0) &&
                c.segments.reduce((a, b) => a + b, 0) === c.inputs[0].samples, "Invalid segments: " + label);
    }
}
export async function inspect(read) {
    const catalog = JSON.parse(decode(await read("catalog.json")));
    check(catalog.schemaVersion === 1 &&
        Array.isArray(catalog.datasets) &&
        catalog.datasets.length, "Invalid catalog");
    const keys = new Set(), used = new Map();
    for (const e of catalog.datasets) {
        const key = e.id + "@" + e.version;
        check(validId(e.id) && validId(e.version) && !keys.has(key), "Invalid or duplicate dataset: " + key);
        keys.add(key);
        safe(e.manifest);
    }
    return Promise.all(catalog.datasets.map(async (e) => {
        const bytes = await read(e.manifest);
        const manifest = JSON.parse(decode(bytes));
        metadata(manifest, e, used);
        return {
            entry: e,
            manifest,
            manifestSha256: await hash(bytes),
            prefix: e.manifest.slice(0, e.manifest.lastIndexOf("/") + 1),
        };
    }));
}
export function audio(b, f) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const u32 = (i) => v.getUint32(i, true), u16 = (i) => v.getUint16(i, true);
    const tag = (i) => String.fromCharCode(...b.subarray(i, i + 4));
    const error = "Invalid WAV: " + f.path;
    check(b.length >= 44 &&
        tag(0) === "RIFF" &&
        u32(4) === b.length - 8 &&
        tag(8) === "WAVE", error);
    let fmt = false;
    for (let i = 12; i + 8 <= b.length;) {
        const n = u32(i + 4), p = i + 8;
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
            check(fmt && n === 2 * f.samples, error);
            const pcm = new Float32Array(n / 2);
            for (let j = 0; j < pcm.length; j++)
                pcm[j] = v.getInt16(p + 2 * j, true) / 32768;
            return {
                pcm,
                sampleRateHz: f.sampleRateHz,
                startSample: f.startSample,
            };
        }
        i = p + n + (n % 2);
    }
    throw Error(error);
}
/** Pull one mono track at a time. Preserve the final partial frame and absolute cursor. */
export async function* frames(track, { epoch = "replay", frameSamples = 320, fromSample = track.startSample, signal, } = {}) {
    check(track.sampleRateHz === 16000 &&
        epoch.length &&
        Number.isSafeInteger(frameSamples) &&
        frameSamples > 0 &&
        Number.isSafeInteger(fromSample) &&
        fromSample >= track.startSample &&
        fromSample <= track.startSample + track.pcm.length, "Invalid replay parameters");
    for (let i = fromSample - track.startSample; i < track.pcm.length; i += frameSamples) {
        signal?.throwIfAborted();
        yield {
            epoch,
            startSample: track.startSample + i,
            sampleRateHz: 16000,
            pcm: track.pcm.slice(i, i + frameSamples),
        };
    }
}
export function select(records, id, o) {
    const record = records.find((r) => r.entry.id === id && r.entry.version === (o.version ?? "1.0.0"));
    check(record, "Unknown dataset: " + id + "@" + (o.version ?? "1.0.0"));
    check(o.manifestSha256 === undefined ||
        o.manifestSha256 === record.manifestSha256, "Manifest hash mismatch: " + id);
    check(o.limit === undefined || (Number.isSafeInteger(o.limit) && o.limit > 0), "Invalid limit");
    const cases = record.manifest.cases
        .filter((c) => (o.language === undefined || o.language === c.language) &&
        (o.split === undefined || o.split === c.split) &&
        (o.caseId === undefined || o.caseId === c.id))
        .slice(0, o.limit);
    check(cases.length, "No matching cases: " + id);
    return { record, cases };
}
export async function load(record, cases, read, signal, verifyFile = verify) {
    const { manifest, manifestSha256, prefix } = record;
    async function file(f) {
        signal?.throwIfAborted();
        const b = await read(prefix + f.path);
        await verifyFile(f, b);
        return b;
    }
    const result = [];
    for (const c of cases) {
        const inputs = await Promise.all(c.inputs.map(file));
        const tracks = isAudio(manifest.task)
            ? inputs.map((b, i) => audio(b, c.inputs[i]))
            : [];
        const reference = c.reference ? decode(await file(c.reference)) : null;
        check(reference === null || (reference.trim() && !reference.includes("\0")), "Invalid reference: " + c.id);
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
export function speech(data) {
    check(data.manifest.task === "speech-transcription", "Expected a speech-transcription dataset");
    return data.cases.map((c) => ({
        ...c,
        ...c.tracks[0],
        language: c.language,
        sampleRateHz: 16000,
        frames: (options) => frames(c.tracks[0], { epoch: c.id, ...options }),
    }));
}
