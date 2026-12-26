import type { Options, FileInfo } from "./core.js";
export declare const packageRoot: string;
export declare const cacheRoot: (o: Options) => string;
export declare const missing: (e: unknown) => boolean;
export declare function contained(base: string, path: string, create?: boolean): Promise<string>;
export declare function reader(root: string, signal?: AbortSignal): (path: string) => Promise<NonSharedBuffer>;
export declare function existing(root: string, path: string, signal?: AbortSignal): Promise<NonSharedBuffer | undefined>;
export declare function verifyNode(f: FileInfo, b: Uint8Array): void;
export declare function store(root: string, path: string, f: FileInfo, b: Uint8Array): Promise<void>;
export interface ByteRange {
    start: number;
    bytes: number;
    sourceBytes: number;
}
export declare function download(url: string, sha: string, o: Options, range?: ByteRange): Promise<string>;
/** Verify a local large file without allocating a second copy in memory. */
export declare function verifiedPath(root: string, path: string, f: FileInfo, signal?: AbortSignal): Promise<string | undefined>;
