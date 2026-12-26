import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { FLACDecoder } from "@wasm-audio-decoders/flac";
import { wav } from "./audio.js";
import { check, hash, decode, type Case, type Options } from "../core.js";
import { download } from "../files.js";

export const mlsRoot =
  "https://huggingface.co/datasets/facebook/multilingual_librispeech/resolve/2e83e61823b4c47dcbcb1980bb88601274127609/data/mls_dutch/test/";
export function mlsArchive(id: string) {
  check(/^\d+_\d+_\d{6}$/.test(id), "Invalid MLS id");
  return id.slice(0, -3) + ".tar.gz";
}
export async function decodeMls(decoder: FLACDecoder, b: Buffer) {
  const r = await decoder.decodeFile(b);
  check(
    r.bitDepth === 16 &&
      r.sampleRate === 16000 &&
      r.channelData.length === 1 &&
      !r.errors.length,
    "Invalid MLS audio",
  );
  const expected = b.readUInt32BE(22);
  let pcm = r.channelData[0];
  if (r.samplesDecoded < expected) {
    // The pinned codec-parser can skip short final frames (e.g. 4429_3991_000591).
    // Match explicit block size (8 or 16 bits), 16 kHz, mono, 16-bit samples.
    // Decode that frame from the original FLAC, then verify the entire PCM below.
    const pos = b.lastIndexOf(
      Buffer.of(
        0xff,
        0xf8,
        expected - r.samplesDecoded <= 256 ? 0x65 : 0x75,
        0x08,
      ),
    );
    check(pos > 42, "Missing final FLAC frame");
    const last = await decoder.decodeFrames([b.subarray(pos)]);
    await decoder.reset();
    check(
      !last.errors.length &&
        last.samplesDecoded + r.samplesDecoded === expected,
      "Incomplete FLAC",
    );
    pcm = new Float32Array(expected);
    pcm.set(r.channelData[0]);
    pcm.set(last.channelData[0], r.samplesDecoded);
  }
  const out = wav(pcm.length, (i) => pcm[i] * 32767);
  // FLAC STREAMINFO contains the checksum of the original uncompressed PCM.
  check(
    b.toString("ascii", 0, 4) === "fLaC" &&
      (b[4] & 127) === 0 &&
      createHash("md5")
        .update(out.subarray(44))
        .digest()
        .equals(b.subarray(26, 42)),
    "MLS PCM differs from FLAC STREAMINFO",
  );
  return out;
}
export async function mls(
  cases: Case[],
  sources: Record<string, string>,
  o: Options,
  archive: (
    path: string,
    want: (name: string) => boolean,
    consume: (name: string, b: Buffer) => Promise<void>,
    signal?: AbortSignal,
  ) => Promise<void>,
) {
  const { FLACDecoder } = await import("@wasm-audio-decoders/flac");
  const text = decode(
    await readFile(
      await download(
        mlsRoot + "transcripts.txt",
        sources["transcripts.txt"],
        o,
      ),
    ),
  );
  const refs = new Map(
    text
      .trimEnd()
      .split(/\r?\n/)
      .map((line) => {
        const [key, value] = line.split("\t");
        return [key, value];
      }),
  );
  const selected = new Map(cases.map((c) => [c.id, c]));
  const clips = new Map<string, Buffer>();
  const decoder = new FLACDecoder();
  await decoder.ready;
  try {
    for (const file of new Set(cases.map((c) => mlsArchive(c.id)))) {
      const path = await download(mlsRoot + "audio/" + file, sources[file], o);
      await archive(
        path,
        (n) => n.endsWith(".flac") && selected.has(n.slice(0, -5)),
        async (n, b) => {
          const id = n.slice(0, -5);
          check(
            !clips.has(id) &&
              (await hash(b)) === selected.get(id)?.sourceSha256,
            "Invalid MLS clip: " + id,
          );
          clips.set(id, await decodeMls(decoder, b));
        },
        o.signal,
      );
    }
  } finally {
    decoder.free();
  }
  return cases.map(({ id }) => {
    const audio = clips.get(id),
      ref = refs.get(id);
    check(audio && ref, "Missing MLS data: " + id);
    return { inputs: [audio], reference: Buffer.from(ref) };
  });
}
