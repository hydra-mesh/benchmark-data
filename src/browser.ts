import { check, inspect, load, select, speech, safe } from "./core.js";
import type { Options } from "./core.js";
export type {
  AudioFrame,
  Case,
  Dataset,
  Entry,
  FileInfo,
  FrameOptions,
  Language,
  LoadedCase,
  Manifest,
  Options,
  SpeechCase,
  Split,
  Track,
} from "./core.js";
export { frames, decode } from "./core.js";

function reader(o: Options) {
  const root = new URL(
    o.root ? o.root.replace(/\/?$/, "/") : "../",
    import.meta.url,
  );
  return async (path: string) => {
    const response = await fetch(new URL(safe(path), root), {
      signal: o.signal,
      redirect: "error",
      cache: o.offline ? "only-if-cached" : "default",
      mode: o.offline ? "same-origin" : "cors",
    });
    if (!response.ok)
      throw Error(
        "Missing served file: " +
          path +
          " (" +
          response.status +
          "). Prepare external datasets in Node first.",
      );
    return new Uint8Array(await response.arrayBuffer());
  };
}
export async function listDatasets(options: Options = {}) {
  return (await inspect(reader(options))).map((r) => r.entry);
}
export async function loadDataset(id: string, options: Options = {}) {
  return get(id, options, false);
}
async function get(id: string, options: Options, speechOnly: boolean) {
  const read = reader(options);
  const { record, cases } = select(await inspect(read), id, options);
  if (speechOnly)
    check(
      record.manifest.task === "speech-transcription",
      "Expected a speech-transcription dataset",
    );
  return load(record, cases, read, options.signal);
}
export async function loadSpeech(
  idOrOptions: string | Options = "fleurs-smoke",
  options: Options = {},
) {
  const id = typeof idOrOptions === "string" ? idOrOptions : "fleurs-smoke";
  const o = typeof idOrOptions === "string" ? options : idOrOptions;
  return speech(await get(id, o, true));
}
