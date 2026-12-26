import type { Options, Case } from "../core.js";
interface Output {
    inputs: Buffer[];
    reference?: Buffer;
}
export declare function render(id: string, cases: Case[], o: Options, parent: (id: string, cases: string[]) => Promise<Output[]>, version: string): Promise<Output[]>;
export declare function originalPath(c: Case, o: Options): Promise<string>;
export {};
