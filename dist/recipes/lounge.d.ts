import { type Case } from "../core.js";
type Output = {
    inputs: Buffer[];
    reference?: Buffer;
};
type Parent = (id: string, ids: string[]) => Promise<Output[]>;
export declare const seatPaths: {
    A: {
        "laptop-left": string;
        "phone-right": string;
        "laptop-back": string;
        "phone-back": string;
    };
    B: {
        "laptop-left": string;
        "phone-right": string;
        "laptop-back": string;
        "phone-back": string;
    };
};
export declare const effectPaths: {
    dice: {
        "laptop-left": string;
        "phone-right": string;
        "laptop-back": string;
        "phone-back": string;
    };
    dog: {
        "laptop-left": string;
        "phone-right": string;
        "laptop-back": string;
        "phone-back": string;
    };
    fan: {
        "laptop-left": string;
        "phone-right": string;
        "laptop-back": string;
        "phone-back": string;
    };
};
export declare function lounge(id: string, cases: Case[], parent: Parent): Promise<Output[]>;
export {};
