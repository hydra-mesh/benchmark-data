export declare const speechIds: ("advantage" | "attack" | "result" | "turn")[];
export declare const noiseIds: string[];
export declare function scene(id: string, lines: Buffer[], noise: Buffer[]): {
    inputs: Buffer<ArrayBuffer>[];
    reference: Buffer<ArrayBuffer> | undefined;
};
export declare function dice(): Buffer<ArrayBuffer>;
/** Paired microphone controls use the exact same utterance gains and positions. */
export declare function readRoom(lines: {
    inputs: Buffer[];
    reference?: Buffer;
}[], beds: Buffer[], busy: boolean): {
    inputs: Buffer<ArrayBuffer>[];
    reference: Buffer<ArrayBuffer>;
    timeline: {
        seat: "A" | "B" | "C";
        startSample: number;
        samples: number;
    }[];
};
