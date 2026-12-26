import { type AudioFrame, type FileInfo } from "./core.js";
export declare function blocks(root: string, path: string, f: FileInfo, epoch: string, signal?: AbortSignal): AsyncGenerator<AudioFrame>;
