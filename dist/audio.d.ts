export declare function round(x: number): number;
export declare function wav(n: number, sample: (i: number) => number): Buffer<ArrayBuffer>;
export declare function fleursWav(b: Buffer): Buffer<ArrayBuffer>;
export declare function balanced(b: Buffer, segments: number[], rms: number): Buffer<ArrayBuffer>;
export declare function room(a: Buffer, b: Buffer): Buffer<ArrayBuffer>[];
