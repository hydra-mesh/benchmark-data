import { decode, check } from "./core.js";
import type { Language } from "./core.js";

export const dictionaries = {
  nl: {
    file: "wordlist.txt",
    repo: "OpenTaal/opentaal-wordlist",
    revision: "b250510dda431785f962019167d1415198ff3905",
    sha256: "12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be",
  },
  en: {
    file: "cmudict.dict",
    repo: "cmusphinx/cmudict",
    revision: "74790861f652b15e4ac49015a90074ad62a27690",
    sha256: "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22",
  },
};
export function dictionaryURL(language: Language) {
  const { file, repo, revision } = dictionaries[language];
  return (
    "https://raw.githubusercontent.com/" + repo + "/" + revision + "/" + file
  );
}
export function words(language: Language, data: Uint8Array) {
  const lines = decode(data).split(/\r?\n/).filter(Boolean);
  if (language === "nl") return lines;
  // CMUdict marks alternate pronunciations with a numeric suffix.
  return [
    ...new Set(
      lines.map((line) => line.split(" ", 1)[0].replace(/\(\d+\)$/, "")),
    ),
  ];
}
export function storageBytes(n: number) {
  check(
    [262143, 262144, 262145].includes(n),
    "Unsupported storage fixture size",
  );
  const out = Buffer.alloc(n);
  let state = 1729;
  for (let i = 0; i < n; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out[i] = state >>> 24;
  }
  return out;
}
export const allocations = [
  { total: 17, weights: [1, 1, 1], expected: [6, 6, 5] },
  { total: 20, weights: [8, null, 2], expected: [11, 7, 2] },
  { total: 2, weights: [null, null, null, null], expected: [1, 1, 0, 0] },
  { total: 48, weights: [6, 3, 1], expected: [29, 14, 5] },
];
