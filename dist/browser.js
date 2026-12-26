import { words } from "./fixtures.js";
import { check, inspect, load, select, speech, safe } from "./core.js";
export { frames, decode } from "./core.js";
function reader(o) {
    const root = new URL(o.root ? o.root.replace(/\/?$/, "/") : "../", import.meta.url);
    return async (path) => {
        const response = await fetch(new URL(safe(path), root), {
            signal: o.signal,
            redirect: "error",
            cache: o.offline ? "only-if-cached" : "default",
            mode: o.offline ? "same-origin" : "cors",
        });
        if (!response.ok)
            throw Error("Missing served file: " +
                path +
                " (" +
                response.status +
                "). Prepare external datasets in Node first.");
        return new Uint8Array(await response.arrayBuffer());
    };
}
export async function listDatasets(options = {}) {
    return (await inspect(reader(options))).map((r) => r.entry);
}
export async function loadDataset(id, options = {}) {
    return get(id, options, false);
}
async function get(id, options, speechOnly) {
    const read = reader(options);
    const { record, cases } = select(await inspect(read), id, options);
    if (speechOnly)
        check(record.manifest.task === "speech-transcription", "Expected a speech-transcription dataset");
    return load(record, cases, read, options.signal);
}
export async function loadSpeech(idOrOptions = "fleurs-smoke", options = {}) {
    const id = typeof idOrOptions === "string" ? idOrOptions : "fleurs-smoke";
    const o = typeof idOrOptions === "string" ? options : idOrOptions;
    return speech(await get(id, o, true));
}
/** Complete pinned headword list. CMUdict variants share one headword. */
export async function loadWords(language, options = {}) {
    const { cases: [c], } = await loadDataset("words-" + language, options);
    const list = words(language, c.inputs[0]);
    check(list.length === c.metadata.wordCount, "Word count mismatch");
    return list;
}
export { addNoise, renderTable, diceRoll, seats, microphones, tabletop, schedule, variants, } from "./table.js";
/** Iterate over prepared recordings without retaining previously decoded cases. */
export async function* iterateSpeech(id, options = {}) {
    const read = reader(options);
    const { record, cases } = select(await inspect(read), id, options);
    check(record.manifest.task === "speech-transcription", "Expected a speech-transcription dataset");
    for (const c of cases) {
        options.signal?.throwIfAborted();
        yield speech(await load(record, [c], read, options.signal))[0];
    }
}
export { livingRoomDevices, captureProfiles, livingRoomBlocks, simulateLivingRoom, } from "./living-room.js";
