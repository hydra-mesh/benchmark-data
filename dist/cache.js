import { lstat, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { cacheRoot, missing } from "./files.js";
import { check } from "./core.js";
async function entries(options) {
    const items = [];
    for (const category of ["files", "sources"]) {
        const dir = join(cacheRoot(options), category);
        try {
            check((await lstat(dir)).isDirectory(), "Unsafe cache directory: " + category);
            for (const name of await readdir(dir)) {
                if (!/^[a-f0-9]{64}$/.test(name))
                    continue;
                const path = join(dir, name);
                const stat = await lstat(path).catch((e) => {
                    if (!missing(e))
                        throw e;
                });
                if (stat?.isFile())
                    items.push({ path, bytes: stat.size, mtime: stat.mtimeMs });
            }
        }
        catch (e) {
            if (!missing(e))
                throw e;
        }
    }
    return items;
}
function summary(items) {
    return {
        files: items.length,
        bytes: items.reduce((sum, item) => sum + item.bytes, 0),
    };
}
/** Count completed, content-addressed source and derived files. */
export async function cacheInfo(options = {}) {
    return summary(await entries(options));
}
/** Explicit maintenance between runs. Evict oldest writes first, or pass zero to clear. */
export async function pruneCache(maxBytes, options = {}) {
    check(Number.isSafeInteger(maxBytes) && maxBytes >= 0, "Invalid cache budget");
    const items = await entries(options);
    let { bytes } = summary(items);
    for (const item of items.sort((a, b) => a.mtime - b.mtime || a.path.localeCompare(b.path))) {
        if (bytes <= maxBytes && maxBytes !== 0)
            break;
        try {
            await unlink(item.path);
        }
        catch (e) {
            if (!missing(e))
                throw e;
        }
        bytes -= item.bytes;
    }
    return cacheInfo(options);
}
