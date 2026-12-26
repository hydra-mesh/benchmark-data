import type { Options } from "./core.js";
export type { AudioFrame, Case, Dataset, Entry, FileInfo, FrameOptions, Language, LoadedCase, Manifest, Options, SpeechCase, Split, Track, } from "./core.js";
export { frames, decode } from "./core.js";
export declare function listDatasets(options?: Options): Promise<import("./core.js").Entry[]>;
export declare function loadDataset(id: string, options?: Options): Promise<import("./core.js").Dataset>;
export declare function loadSpeech(idOrOptions?: string | Options, options?: Options): Promise<import("./core.js").SpeechCase[]>;
/** Complete pinned headword list. CMUdict variants share one headword. */
export declare function loadWords(language: "nl" | "en", options?: Options): Promise<string[]>;
export { addNoise, renderTable, diceRoll, seats, microphones, tabletop, schedule, variants, } from "./table.js";
export type { TableSource, Position, Variant } from "./table.js";
/** Iterate over prepared recordings without retaining previously decoded cases. */
export declare function iterateSpeech(id: string, options?: Options): AsyncGenerator<import("./core.js").SpeechCase, void, unknown>;
export { livingRoomDevices, captureProfiles, livingRoomBlocks, simulateLivingRoom, } from "./living-room.js";
export type { Device, RoomInput, Capture, ResponseBank, } from "./living-room.js";
