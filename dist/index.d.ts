import type { Options } from "./core.js";
export type { AudioFrame, Case, Dataset, Entry, FileInfo, FrameOptions, Language, LoadedCase, Manifest, Options, SpeechCase, Split, Track, } from "./core.js";
export { frames, decode } from "./core.js";
export declare function listDatasets(options?: Options): Promise<import("./core.js").Entry[]>;
/** Read verified inputs, fetching missing external data into a user cache on demand. */
export declare function loadDataset(id: string, options?: Options): Promise<import("./core.js").Dataset>;
/** Return mono speech with literal references and replayable frames. */
export declare function loadSpeech(idOrOptions?: string | Options, options?: Options): Promise<import("./core.js").SpeechCase[]>;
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
