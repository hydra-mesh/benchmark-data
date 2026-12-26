import type { Language } from "./core.js";
export declare const dictionaries: {
    nl: {
        file: string;
        repo: string;
        revision: string;
        sha256: string;
    };
    en: {
        file: string;
        repo: string;
        revision: string;
        sha256: string;
    };
};
export declare function dictionaryURL(language: Language): string;
export declare function words(language: Language, data: Uint8Array): string[];
export declare function storageBytes(n: number): Buffer<ArrayBuffer>;
export declare const allocations: {
    total: number;
    weights: (number | null)[];
    expected: number[];
}[];
