import type { Options } from "./core.js";
export type { AudioFrame, Case, Dataset, Entry, FileInfo, FrameOptions, Language, LoadedCase, Manifest, Options, SpeechCase, Split, Track, } from "./core.js";
export { frames, decode } from "./core.js";
export declare function listDatasets(options?: Options): Promise<import("./core.js").Entry[]>;
/** Read verified inputs, fetching missing external data into a user cache on demand. */
export declare function loadDataset(id: string, options?: Options): Promise<import("./core.js").Dataset>;
/** Return mono speech with literal references and replayable frames. */
export declare function loadSpeech(idOrOptions?: string | Options, options?: Options): Promise<import("./core.js").SpeechCase[]>;
/** Fetch and release one case at a time for long benchmarks. */
export declare function iterateSpeech(id: string, options?: Options): AsyncGenerator<import("./core.js").SpeechCase, void, unknown>;
/** Materialize selected files beside their manifest in a checkout. */
export declare function prepareDataset(id: string, options?: Options & {
    rebuild?: boolean;
}): Promise<import("./core.js").Dataset>;
/** Require all selected files locally. No cache or downloads. */
export declare function validateDataset(id: string, options?: Options): Promise<import("./core.js").Dataset>;
export declare function validateCollection(options?: Pick<Options, "root" | "signal">): Promise<{
    manifestSha256: string;
    count: number;
    external: boolean;
    id: string;
    version: string;
    manifest: string;
}[]>;
/** Complete pinned headword list. CMUdict variants share one headword. */
export declare function loadWords(language: "nl" | "en", options?: Options): Promise<string[]>;
export { addNoise, renderTable, diceRoll, seats, microphones, tabletop, schedule, variants, } from "./table.js";
export type { TableSource, Position, Variant } from "./table.js";
/** Verified, read-only path to a full MP3. The cached path need not have an extension. */
export declare function recordingPath(caseId: string, options?: Options): Promise<string>;
export { livingRoomDevices, captureProfiles, livingRoomBlocks, simulateLivingRoom, } from "./living-room.js";
export type { Device, RoomInput, Capture, ResponseBank, } from "./living-room.js";
export { cacheInfo, pruneCache } from "./cache.js";
/** Replay prepared canonical speech WAVs in at most 65536-sample blocks. No network access. */
export declare function iterateSpeechBlocks(id: string, options?: Options): AsyncGenerator<import("./core.js").AudioFrame, void, any>;
