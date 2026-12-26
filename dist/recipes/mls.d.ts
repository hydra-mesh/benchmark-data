import type { FLACDecoder } from "@wasm-audio-decoders/flac";
import { type Case, type Options } from "../core.js";
export declare const mlsRoot = "https://huggingface.co/datasets/facebook/multilingual_librispeech/resolve/2e83e61823b4c47dcbcb1980bb88601274127609/data/mls_dutch/test/";
export declare function mlsArchive(id: string): string;
export declare function decodeMls(decoder: FLACDecoder, b: Buffer): Promise<Buffer<ArrayBuffer>>;
export declare function mls(cases: Case[], sources: Record<string, string>, o: Options, archive: (path: string, want: (name: string) => boolean, consume: (name: string, b: Buffer) => Promise<void>, signal?: AbortSignal) => Promise<void>): Promise<{
    inputs: Buffer<ArrayBufferLike>[];
    reference: Buffer<ArrayBuffer>;
}[]>;
