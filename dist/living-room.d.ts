import { type Track } from "./core.js";
export interface ResponseBank {
    manifest: {
        task: string;
    };
    cases: {
        id: string;
        tracks: Track[];
    }[];
}
export type Device = {
    id: string;
    profile: "laptop" | "phone" | "flat";
    response: string;
};
export type RoomInput = {
    track: Track;
    gain?: number;
    paths?: Readonly<Record<string, string>>;
};
export type Capture = Track & {
    device: string;
};
export declare const livingRoomDevices: readonly [{
    readonly id: "laptop-left";
    readonly profile: "laptop";
    readonly response: "IR01";
}, {
    readonly id: "phone-right";
    readonly profile: "phone";
    readonly response: "IR07";
}, {
    readonly id: "laptop-back";
    readonly profile: "laptop";
    readonly response: "IR10";
}, {
    readonly id: "phone-back";
    readonly profile: "phone";
    readonly response: "IR19";
}];
export declare const captureProfiles: {
    readonly laptop: {
        readonly highPassHz: 95;
        readonly lowPassHz: 7200;
        readonly gain: 1;
    };
    readonly phone: {
        readonly highPassHz: 180;
        readonly lowPassHz: 5200;
        readonly gain: 1.3;
    };
    readonly flat: {
        readonly highPassHz: 0;
        readonly lowPassHz: 8000;
        readonly gain: 1;
    };
};
/** Yield simultaneous blocks with absolute sample offsets, including the final decay. */
export declare function livingRoomBlocks(inputs: readonly RoomInput[], bank: ResponseBank, devices?: readonly Device[]): Generator<Capture[]>;
/** Render complete tracks. For long clips, consume livingRoomBlocks instead. */
export declare function simulateLivingRoom(inputs: readonly RoomInput[], bank: ResponseBank, devices?: readonly Device[]): Capture[];
