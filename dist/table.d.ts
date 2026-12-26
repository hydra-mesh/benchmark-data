import type { Track } from "./core.js";
export type Position = readonly [number, number, number];
export type TableSource = {
    pcm: Float32Array;
    startSample: number;
    position: Position;
    gain?: number;
};
export declare const seats: {
    readonly A: readonly [1.1, 1.3, 1.2];
    readonly B: readonly [3.9, 2.4, 1.2];
    readonly C: readonly [2.6, 3.2, 1.25];
};
export declare const microphones: readonly [{
    readonly id: "laptop";
    readonly position: readonly [1.5, 1.5, 0.82];
    readonly highPassHz: 95;
    readonly lowPassHz: 7200;
}, {
    readonly id: "phone";
    readonly position: readonly [3.5, 2.3, 0.85];
    readonly highPassHz: 180;
    readonly lowPassHz: 5200;
}];
/** Free-field spreading plus six first-order image sources. All positions are in metres. */
export declare function renderTable(sources: readonly TableSource[], samples: number): Track[];
/** Three dice. Impacts get closer and quieter as each die loses energy. */
export declare function diceRoll(seed?: number): Float32Array;
export declare const turns: readonly [{
    readonly id: "turn";
    readonly seat: "A";
    readonly startSample: 8000;
    readonly words: readonly ["mijn", "beurt"];
    readonly text: "Mijn beurt.";
}, {
    readonly id: "attack";
    readonly seat: "B";
    readonly startSample: 36800;
    readonly words: readonly ["+attack", "+roll"];
    readonly text: "Attack roll.";
}, {
    readonly id: "advantage";
    readonly seat: "A";
    readonly startSample: 62400;
    readonly words: readonly ["ik", "rol", "met", "+advantage"];
    readonly text: "Ik rol met advantage.";
}, {
    readonly id: "result";
    readonly seat: "A";
    readonly startSample: 121600;
    readonly words: readonly ["achttien"];
    readonly text: "Achttien.";
}];
export declare const variants: readonly ["quiet", "dice", "fan", "dog", "busy", "overlap"];
export type Variant = (typeof variants)[number];
export declare const duration = 160000;
export declare function schedule(variant: Variant): ({
    id: "turn";
    seat: "A";
    words: readonly ["mijn", "beurt"];
    text: "Mijn beurt.";
    startSample: number;
} | {
    id: "attack";
    seat: "B";
    words: readonly ["+attack", "+roll"];
    text: "Attack roll.";
    startSample: number;
} | {
    id: "advantage";
    seat: "A";
    words: readonly ["ik", "rol", "met", "+advantage"];
    text: "Ik rol met advantage.";
    startSample: number;
} | {
    id: "result";
    seat: "A";
    words: readonly ["achttien"];
    text: "Achttien.";
    startSample: number;
})[];
export declare function tabletop(variant: Variant, clips: Record<string, Float32Array>): Track[];
/** Add repeatable background noise at the requested whole-clip signal/noise ratio. */
export declare function addNoise(track: Track, background: Track, snrDb: number, offset?: number): Track;
