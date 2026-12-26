import { type Options, type Case } from "../core.js";
export declare const archiveURL = "https://ndownloader.figshare.com/files/17458448";
export declare const archiveHash = "6fdf95e90d633e3776b3581cb89c08a32b7d441b377f24885bcf12eee046d033";
export declare function monoResponse(b: Buffer): Buffer<ArrayBuffer>;
export declare function impulses(cases: Case[], o: Options): Promise<{
    inputs: Buffer<ArrayBuffer>[];
}[]>;
