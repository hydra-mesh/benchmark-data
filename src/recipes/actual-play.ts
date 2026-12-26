import { wav } from "./audio.js";
import { check } from "../core.js";

// 160 phases for the exact 441:160 ratio. Hann-windowed sinc, cutoff 7.2 kHz.
const taps = Array.from({ length: 160 }, (_, phase) => {
  const kernel = Array.from({ length: 64 }, (_, i) => {
    const x = i - 31 - phase / 160;
    const a = ((2 * Math.PI * 7200) / 44100) * x;
    return (a ? Math.sin(a) / a : 1) * (1 + Math.cos((Math.PI * x) / 32));
  });
  const sum = kernel.reduce((a, b) => a + b);
  return kernel.map((v) => (v * 32768) / sum);
});

export async function playWav(mp3: Buffer, seconds: 120 | 1800 = 120) {
  const { MPEGDecoder } = await import("mpg123-decoder");
  const decoder = new MPEGDecoder({ enableGapless: false });
  await decoder.ready;
  try {
    const { channelData, sampleRate, samplesDecoded } = decoder.decode(mp3);
    check(
      channelData.length === 2 &&
        Buffer.from(
          channelData[0].buffer,
          channelData[0].byteOffset,
          channelData[0].byteLength,
        ).equals(
          Buffer.from(
            channelData[1].buffer,
            channelData[1].byteOffset,
            channelData[1].byteLength,
          ),
        ) &&
        sampleRate === 44100 &&
        samplesDecoded >= (seconds + 2) * 44100,
      "Expected sufficient duration of 44.1 kHz mono",
    );
    const pcm = channelData[0];
    // Skip a second so no sample depends on the missing MP3 bit reservoir.
    return wav(seconds * 16000, (i) => {
      const t = i * 441,
        start = 44100 + Math.floor(t / 160) - 31,
        weights = taps[t % 160];
      let sum = 0;
      for (let j = 0; j < 64; j++) sum += weights[j] * pcm[start + j];
      return sum;
    });
  } finally {
    decoder.free();
  }
}

export function transcript(raw: Buffer) {
  const { TURNS }: { TURNS: { NAMES: string[]; UTTERANCES: string[] }[] } =
    JSON.parse(raw.toString("utf8"));
  check(TURNS.length > 0, "Empty session");
  return Buffer.from(
    TURNS.map(({ NAMES, UTTERANCES }) => {
      check(
        NAMES.every((n) => typeof n === "string") &&
          UTTERANCES.every((u) => typeof u === "string"),
        "Invalid turn",
      );
      return JSON.stringify({ speakers: NAMES, utterances: UTTERANCES });
    }).join("\n") + "\n",
  );
}
