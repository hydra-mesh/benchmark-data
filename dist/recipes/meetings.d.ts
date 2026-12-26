import { type Case, type Options } from "../core.js";
export declare const amiRoot = "https://groups.inf.ed.ac.uk/ami/";
export declare const annotation = "AMICorpusAnnotations/ami_public_manual_1.6.2.zip";
export declare const trackName: (meeting: string, channel: string) => string;
export declare function crop(b: Buffer, start: number, samples: number): Buffer<ArrayBuffer>;
export declare function wordsIn(xml: string, start: number, samples: number): {
    from: number;
    to: number;
    text: string;
}[];
export declare function meetings(cases: Case[], sources: Record<string, string>, o: Options): Promise<{
    inputs: Buffer<ArrayBufferLike>[];
    reference: Buffer<ArrayBuffer> | undefined;
}[]>;
