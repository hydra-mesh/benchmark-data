import { createHash } from "node:crypto";
import { open } from "node:fs/promises";
import { check } from "./core.js";
import { contained } from "./files.js";
// Hash the complete WAV before exposing any audio. Recheck each block on replay
// so concurrent edits cannot replace the verified samples between passes.
export async function* blocks(root, path, f, epoch, signal) {
    const file = await open(await contained(root, path), "r");
    try {
        const bytes = f.bytes;
        const error = "Integrity failure: " + path;
        check((await file.stat()).size === bytes && bytes === 44 + f.samples * 2, error);
        const buffer = Buffer.alloc(131072);
        async function read(offset, size) {
            let n = 0;
            while (n < size) {
                signal?.throwIfAborted();
                const { bytesRead } = await file.read(buffer, n, size - n, offset + n);
                check(bytesRead > 0, error);
                n += bytesRead;
            }
            return buffer.subarray(0, size);
        }
        const header = await read(0, 44);
        check(header.toString("ascii", 0, 4) === "RIFF" &&
            header.readUInt32LE(4) === bytes - 8 &&
            header.toString("ascii", 8, 16) === "WAVEfmt " &&
            header.readUInt32LE(16) === 16 &&
            header.readUInt16LE(20) === 1 &&
            header.readUInt16LE(22) === 1 &&
            header.readUInt32LE(24) === 16000 &&
            header.readUInt32LE(28) === 32000 &&
            header.readUInt16LE(32) === 2 &&
            header.readUInt16LE(34) === 16 &&
            header.toString("ascii", 36, 40) === "data" &&
            header.readUInt32LE(40) === bytes - 44, "Expected canonical PCM16 WAV: " + path);
        const full = createHash("sha256").update(header);
        const hashes = [];
        const hash = (b) => createHash("sha256").update(b).digest("hex");
        const chunk = (p) => read(p, Math.min(buffer.length, bytes - p));
        for (let p = 44; p < bytes; p += buffer.length) {
            const b = await chunk(p);
            full.update(b);
            hashes.push(hash(b));
        }
        check(full.digest("hex") === f.sha256, error);
        for (let p = 44, i = 0; p < bytes; p += buffer.length, i++) {
            const b = await chunk(p);
            check(hash(b) === hashes[i], error);
            const pcm = new Float32Array(b.length / 2);
            for (let j = 0; j < pcm.length; j++)
                pcm[j] = b.readInt16LE(2 * j) / 32768;
            yield {
                pcm,
                startSample: f.startSample + (p - 44) / 2,
                epoch,
                sampleRateHz: 16000,
            };
        }
    }
    finally {
        await file.close();
    }
}
