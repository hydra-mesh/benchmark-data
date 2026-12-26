import { check } from "../core.js";

// Preserve v1 quantisation, including nearest-even ties at half an LSB.
export function round(x: number) {
  const n = Math.floor(x);
  return x === n + 0.5 && n % 2 === 0 ? n : Math.round(x);
}
export function wav(n: number, sample: (i: number) => number) {
  const b = Buffer.alloc(44 + 2 * n);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++)
    b.writeInt16LE(
      Math.max(-32768, Math.min(32767, round(sample(i)))),
      44 + i * 2,
    );
  return b;
}
export function fleursWav(b: Buffer) {
  check(
    b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 16) === "WAVEfmt " &&
      b.readUInt16LE(20) === 3 &&
      b.readUInt16LE(22) === 1 &&
      b.readUInt32LE(24) === 16000 &&
      b.toString("ascii", 50, 54) === "data" &&
      b.readUInt32LE(54) === b.length - 58,
    "Invalid FLEURS WAV",
  );
  return wav((b.length - 58) / 4, (i) => b.readFloatLE(58 + 4 * i) * 32768);
}
export function balanced(b: Buffer, segments: number[], rms: number) {
  const result = Buffer.from(b);
  let pos = 44;
  for (const n of segments) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += b.readInt16LE(pos + 2 * i) ** 2;
    const factor = (rms * 32768) / Math.sqrt(sum / n);
    for (let i = 0; i < n; i++, pos += 2)
      result.writeInt16LE(round(b.readInt16LE(pos) * factor), pos);
  }
  check(pos === b.length, "Unexpected segment lengths");
  return result;
}
export function room(a: Buffer, b: Buffer) {
  const n = Math.max(a.length / 2 - 22, b.length / 2 - 22 + 4000) + 32;
  const at = (raw: Buffer, i: number) =>
    i < 0 || 44 + 2 * i >= raw.length ? 0 : raw.readInt16LE(44 + 2 * i);
  return [
    wav(n, (i) => Math.floor((3 * at(a, i) + at(b, i - 4024)) / 4)),
    wav(n, (i) => Math.floor((at(a, i - 32) + 3 * at(b, i - 4000)) / 4)),
  ];
}
