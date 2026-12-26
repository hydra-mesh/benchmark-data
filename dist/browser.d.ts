import type { Options } from "./core.js";
export type { AudioFrame, Case, Dataset, Entry, FileInfo, FrameOptions, Language, LoadedCase, Manifest, Options, SpeechCase, Split, Track, } from "./core.js";
export { frames, decode } from "./core.js";
export declare function listDatasets(options?: Options): Promise<import("./core.js").Entry[]>;
export declare function loadDataset(id: string, options?: Options): Promise<import("./core.js").Dataset>;
export declare function loadSpeech(idOrOptions?: string | Options, options?: Options): Promise<import("./core.js").SpeechCase[]>;
