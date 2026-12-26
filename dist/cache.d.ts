import { type Options } from "./core.js";
type Location = Pick<Options, "cacheDir">;
/** Count completed, content-addressed source and derived files. */
export declare function cacheInfo(options?: Location): Promise<{
    files: number;
    bytes: number;
}>;
/** Explicit maintenance between runs. Evict oldest writes first, or pass zero to clear. */
export declare function pruneCache(maxBytes: number, options?: Location): Promise<{
    files: number;
    bytes: number;
}>;
export {};
