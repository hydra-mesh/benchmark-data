import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, writeFile, readFile, link, unlink, realpath, lstat, } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import { check, safe } from "./core.js";
export const packageRoot = fileURLToPath(new URL("../", import.meta.url));
export const cacheRoot = (o) => o.cacheDir ?? join(homedir(), ".cache", "hydra-mesh", "benchmark-data");
export const missing = (e) => e?.code === "ENOENT";
export async function contained(base, path, create = false) {
    safe(path);
    if (create)
        await mkdir(base, { recursive: true });
    let p = await realpath(base);
    const parts = path.split("/");
    for (let i = 0; i < parts.length; i++) {
        p = join(p, parts[i]);
        if (create && i < parts.length - 1)
            await mkdir(p, { recursive: true });
        const stat = await lstat(p).catch((e) => {
            if (create && missing(e))
                return;
            throw e;
        });
        check(!stat ||
            (!stat.isSymbolicLink() &&
                (i === parts.length - 1 ? stat.isFile() : stat.isDirectory())), "Unsafe file: " + path);
    }
    return p;
}
export function reader(root, signal) {
    return async (path) => readFile(await contained(root, path), { signal });
}
export async function existing(root, path, signal) {
    try {
        return await reader(root, signal)(path);
    }
    catch (e) {
        if (!missing(e))
            throw e;
        return undefined;
    }
}
// Publish only a complete file. Concurrent writers may only supply the same digest.
async function atomic(root, path, write) {
    const dest = await contained(root, path, true);
    const tmp = join(dirname(dest), randomUUID() + ".part");
    try {
        await write(tmp);
        try {
            await link(tmp, dest);
        }
        catch (e) {
            if (e.code !== "EEXIST")
                throw e;
        }
    }
    finally {
        await unlink(tmp).catch((e) => {
            if (!missing(e))
                throw e;
        });
    }
    return contained(root, path);
}
export function verifyNode(f, b) {
    check(b.byteLength === f.bytes &&
        createHash("sha256").update(b).digest("hex") === f.sha256, "Integrity failure: " + f.path);
}
export async function store(root, path, f, b) {
    verifyNode(f, b);
    const dest = await atomic(root, path, async (tmp) => {
        await writeFile(tmp, b, { flag: "wx", mode: 0o600 });
    });
    verifyNode(f, await readFile(dest));
}
async function digest(path, signal) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path, { signal }))
        hash.update(chunk);
    return hash.digest("hex");
}
class PermanentFailure extends Error {
}
const transfers = new Map();
export async function download(url, sha, o, range) {
    const timeout = o.downloadTimeoutMs ?? 600000;
    check(Number.isInteger(timeout) && timeout > 0 && timeout <= 2147483647, "Invalid downloadTimeoutMs");
    // A cancelled or offline caller must never inherit someone else's network request.
    if (o.signal || o.offline)
        return transfer(url, sha, o, timeout, range);
    const key = JSON.stringify([resolve(cacheRoot(o)), url, sha, range, timeout]);
    const active = transfers.get(key);
    if (active)
        return active;
    const job = transfer(url, sha, o, timeout, range);
    transfers.set(key, job);
    try {
        return await job;
    }
    finally {
        transfers.delete(key);
    }
}
async function transfer(url, sha, o, timeout, range) {
    check(/^[a-f0-9]{64}$/.test(sha), "Invalid source digest");
    const dir = cacheRoot(o), name = "sources/" + sha;
    try {
        const path = await contained(dir, name);
        check((await digest(path, o.signal)) === sha, "Corrupt source cache: " + path);
        return path;
    }
    catch (e) {
        if (!missing(e))
            throw e;
    }
    check(!o.offline, "Offline and source absent: " + url);
    let lastError;
    for (let retry = 0; retry < 3; retry++) {
        o.signal?.throwIfAborted();
        try {
            const path = await atomic(dir, name, async (tmp) => {
                const bounds = range
                    ? range.start + "-" + (range.start + range.bytes - 1)
                    : "";
                const deadline = AbortSignal.timeout(timeout);
                const signal = o.signal
                    ? AbortSignal.any([o.signal, deadline])
                    : deadline;
                const response = await fetch(url, {
                    signal,
                    headers: range
                        ? { Range: "bytes=" + bounds, "Accept-Encoding": "identity" }
                        : undefined,
                });
                if (!response.ok || !response.body) {
                    await response.body?.cancel();
                    const message = "Download failed: " + response.status + " " + url;
                    if (response.status >= 500 || [408, 429].includes(response.status))
                        throw Error(message);
                    throw new PermanentFailure(message);
                }
                if (range &&
                    (response.status !== 206 ||
                        response.headers.get("content-range") !==
                            "bytes " + bounds + "/" + range.sourceBytes)) {
                    await response.body?.cancel();
                    throw new PermanentFailure("Unexpected byte range: " + response.status + " " + url);
                }
                const body = response.body;
                async function* chunks() {
                    const stream = body.getReader();
                    let received = 0;
                    try {
                        while (true) {
                            const { done, value } = await stream.read();
                            if (done)
                                break;
                            received += value.length;
                            if (range && received > range.bytes)
                                throw new PermanentFailure("Oversized range");
                            yield value;
                        }
                    }
                    finally {
                        await stream.cancel();
                    }
                }
                await pipeline(chunks(), createWriteStream(tmp, { flags: "wx", mode: 0o600 }), { signal }).catch((error) => {
                    signal.throwIfAborted();
                    throw error;
                });
                if ((await digest(tmp, o.signal)) !== sha)
                    throw new PermanentFailure("Source hash mismatch: " + url);
            });
            check((await digest(path, o.signal)) === sha, "Invalid cached download: " + url);
            return path;
        }
        catch (e) {
            o.signal?.throwIfAborted();
            lastError = e;
            if (e instanceof PermanentFailure)
                throw e;
            if (retry < 2)
                await delay(500 * (retry + 1), undefined, { signal: o.signal });
        }
    }
    throw lastError;
}
/** Verify a local large file without allocating a second copy in memory. */
export async function verifiedPath(root, path, f, signal) {
    let full;
    try {
        full = await contained(root, path);
    }
    catch (e) {
        if (missing(e))
            return undefined;
        throw e;
    }
    check((await lstat(full)).size === f.bytes &&
        (await digest(full, signal)) === f.sha256, "Integrity failure: " + path);
    return full;
}
