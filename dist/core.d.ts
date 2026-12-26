export type Split = "smoke" | "tuning" | "evaluation";
export type Language = "nl" | "en";
export interface FileInfo {
    channel?: string;
    path: string;
    sha256: string;
    bytes: number;
    startSample?: number;
    sampleRateHz?: number;
    samples?: number;
    channels?: number;
    bits?: number;
}
export interface Case {
    id: string;
    split: Split;
    language?: Language;
    inputs: FileInfo[];
    reference: FileInfo | null;
    origins: string[];
    segments?: number[];
    [key: string]: unknown;
}
export interface Manifest {
    schemaVersion: 1;
    id: string;
    version: string;
    task: string;
    source: string;
    revision: string;
    license: string;
    external?: boolean;
    cases: Case[];
    [key: string]: unknown;
}
export interface Entry {
    id: string;
    version: string;
    manifest: string;
}
export interface Options {
    /** Path to a trusted checkout in Node, or URL of a served collection in browsers. */
    root?: string;
    version?: string;
    manifestSha256?: string;
    language?: Language;
    split?: Split;
    caseId?: string;
    limit?: number;
    signal?: AbortSignal;
    /** Node only. Refuse network access. */
    offline?: boolean;
    /** Node only. Directory with authorized source files for local imports. */
    sourceDir?: string;
    /** Node only. Verified external files are cached outside the package. */
    cacheDir?: string;
    /** Node source download deadline per attempt, in milliseconds (default 600000). */
    downloadTimeoutMs?: number;
    /** Required to fetch the noncommercial ESC recordings. */
    nonCommercial?: boolean;
}
export declare function check(value: unknown, label: string): asserts value;
export declare function safe(path: string): string;
export declare const decode: (b: Uint8Array) => string;
export declare function hash(bytes: Uint8Array): Promise<string>;
export declare function verify(f: FileInfo, b: Uint8Array): Promise<void>;
export declare const isAudio: (task: string) => boolean;
export interface RecordInfo {
    entry: Entry;
    manifest: Manifest;
    manifestSha256: string;
    prefix: string;
}
export type Read = (path: string) => Promise<Uint8Array>;
export declare function inspect(read: Read): Promise<RecordInfo[]>;
export interface Track {
    pcm: Float32Array;
    sampleRateHz: number;
    startSample: number;
}
export declare function audio(b: Uint8Array, f: FileInfo): Track;
export interface AudioFrame {
    epoch: string;
    startSample: number;
    sampleRateHz: 16000;
    pcm: Float32Array;
}
export interface FrameOptions {
    epoch?: string;
    frameSamples?: number;
    fromSample?: number;
    signal?: AbortSignal;
}
/** Pull one mono track at a time. Preserve the final partial frame and absolute cursor. */
export declare function frames(track: Track, { epoch, frameSamples, fromSample, signal, }?: FrameOptions): AsyncGenerator<AudioFrame>;
export interface LoadedCase {
    id: string;
    language?: Language;
    split: Split;
    metadata: Case;
    inputs: Uint8Array[];
    tracks: Track[];
    reference: string | null;
}
export interface Dataset {
    manifest: Manifest;
    manifestSha256: string;
    cases: LoadedCase[];
}
export interface SpeechCase extends LoadedCase, Track {
    language: Language;
    sampleRateHz: 16000;
    frames: (options?: FrameOptions) => AsyncGenerator<AudioFrame>;
}
export declare function select(records: RecordInfo[], id: string, o: Options): {
    record: RecordInfo;
    cases: Case[];
};
export declare function load(record: RecordInfo, cases: Case[], read: Read, signal?: AbortSignal, verifyFile?: (f: FileInfo, b: Uint8Array) => void | Promise<void>): Promise<Dataset>;
export declare function speech(data: Dataset): SpeechCase[];
