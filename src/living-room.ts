import { check, type Track } from "./core.js";

export interface ResponseBank {
  manifest: { task: string };
  cases: { id: string; tracks: Track[] }[];
}
export type Device = {
  id: string;
  profile: "laptop" | "phone" | "flat";
  response: string;
};
export type RoomInput = {
  track: Track;
  gain?: number;
  paths?: Readonly<Record<string, string>>;
};
export type Capture = Track & { device: string };
export const livingRoomDevices = [
  { id: "laptop-left", profile: "laptop", response: "IR01" },
  { id: "phone-right", profile: "phone", response: "IR07" },
  { id: "laptop-back", profile: "laptop", response: "IR10" },
  { id: "phone-back", profile: "phone", response: "IR19" },
] as const satisfies readonly Device[];

const rate = 16000,
  block = 16384,
  n = 2 * block;
const cos = Float64Array.from({ length: block }, (_, k) =>
  Math.cos((2 * Math.PI * k) / n),
);
const sin = Float64Array.from({ length: block }, (_, k) =>
  Math.sin((2 * Math.PI * k) / n),
);

// In-place radix-2 FFT. Each hop has space for the entire 12,799-sample tail.
function fft(re: Float64Array, im: Float64Array, inverse = false) {
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const x = re[i],
        y = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = x;
      im[j] = y;
    }
  }
  for (let width = 2; width <= n; width *= 2) {
    const half = width / 2,
      stride = n / width;
    for (let a = 0; a < n; a += width)
      for (let k = 0; k < half; k++) {
        const l = a + k,
          r = l + half,
          c = cos[k * stride],
          s = inverse ? sin[k * stride] : -sin[k * stride];
        const x = c * re[r] - s * im[r],
          y = c * im[r] + s * re[r];
        re[r] = re[l] - x;
        im[r] = im[l] - y;
        re[l] += x;
        im[l] += y;
      }
  }
  if (inverse)
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
}
function spectrum(pcm: Float32Array) {
  const re = new Float64Array(n),
    im = new Float64Array(n);
  re.set(pcm);
  fft(re, im);
  return { re, im };
}

// Illustrative capture profiles, not measurements of commercial devices.
export const captureProfiles = {
  laptop: { highPassHz: 95, lowPassHz: 7200, gain: 1 },
  phone: { highPassHz: 180, lowPassHz: 5200, gain: 1.3 },
  flat: { highPassHz: 0, lowPassHz: 8000, gain: 1 },
} as const;
function capture(profile: Device["profile"]) {
  check(Object.hasOwn(captureProfiles, profile), "Unknown device profile");
  const { highPassHz, lowPassHz, gain } = captureProfiles[profile];
  const hp = Math.exp((-2 * Math.PI * highPassHz) / rate),
    lp = Math.exp((-2 * Math.PI * lowPassHz) / rate);
  let prev = 0,
    high = 0,
    low = 0;
  return (x: number) => {
    if (profile === "flat") return x;
    high = hp * (high + x - prev);
    prev = x;
    low = lp * low + (1 - lp) * high;
    return profile === "phone"
      ? Math.tanh(low * gain)
      : Math.min(1, Math.max(-1, low));
  };
}

/** Yield simultaneous blocks with absolute sample offsets, including the final decay. */
export function* livingRoomBlocks(
  inputs: readonly RoomInput[],
  bank: ResponseBank,
  devices: readonly Device[] = livingRoomDevices,
): Generator<Capture[]> {
  check(
    bank.manifest.task === "impulse-response" &&
      inputs.length &&
      devices.length &&
      new Set(devices.map((d) => d.id)).size === devices.length,
    "Invalid room layout",
  );
  const kernels = new Map<string, ReturnType<typeof spectrum>>();
  let tail = 0,
    end = 0;
  const routes = inputs.map(({ track, gain = 1, paths }) => {
    check(
      track.sampleRateHz === rate &&
        Number.isSafeInteger(track.startSample) &&
        track.startSample >= 0 &&
        track.pcm.length &&
        Number.isFinite(gain) &&
        track.pcm.every(Number.isFinite),
      "Invalid room source",
    );
    end = Math.max(end, track.startSample + track.pcm.length);
    return devices.map((d) => {
      const key = paths?.[d.id] ?? d.response;
      let kernel = kernels.get(key);
      if (!kernel) {
        const ir = bank.cases.find((c) => c.id === key)?.tracks[0];
        check(
          ir &&
            ir.sampleRateHz === rate &&
            ir.startSample === 0 &&
            ir.pcm.length === 12800,
          "Missing or invalid response: " + key,
        );
        kernel = spectrum(ir.pcm);
        kernels.set(key, kernel);
        tail = ir.pcm.length - 1;
      }
      return kernel;
    });
  });
  const outputs = devices.map((d) => ({
    filter: capture(d.profile),
    overlap: new Float64Array(block),
    re: new Float64Array(n),
    im: new Float64Array(n),
  }));
  for (let pos = 0; pos < end + tail; pos += block) {
    for (const out of outputs) {
      out.re.fill(0);
      out.im.fill(0);
    }
    for (const [index, { track, gain = 1 }] of inputs.entries()) {
      const offset = pos - track.startSample,
        first = Math.max(0, offset),
        last = Math.min(track.pcm.length, offset + block);
      if (last <= first) continue;
      const pcm = new Float32Array(block);
      pcm.set(track.pcm.subarray(first, last), first - offset);
      const x = spectrum(pcm);
      for (const [j, h] of routes[index].entries()) {
        const { re, im } = outputs[j];
        for (let k = 0; k < n; k++) {
          re[k] += gain * (x.re[k] * h.re[k] - x.im[k] * h.im[k]);
          im[k] += gain * (x.re[k] * h.im[k] + x.im[k] * h.re[k]);
        }
      }
    }
    yield outputs.map(({ re, im, overlap, filter }, j) => {
      fft(re, im, true);
      const pcm = new Float32Array(Math.min(block, end + tail - pos));
      for (let i = 0; i < pcm.length; i++) pcm[i] = filter(re[i] + overlap[i]);
      overlap.set(re.subarray(block));
      return {
        device: devices[j].id,
        startSample: pos,
        sampleRateHz: rate,
        pcm,
      };
    });
  }
}

/** Render complete tracks. For long clips, consume livingRoomBlocks instead. */
export function simulateLivingRoom(
  inputs: readonly RoomInput[],
  bank: ResponseBank,
  devices: readonly Device[] = livingRoomDevices,
): Capture[] {
  const blocks = livingRoomBlocks(inputs, bank, devices);
  const first = blocks.next();
  check(!first.done, "Empty room");
  const length =
    Math.max(...inputs.map(({ track: t }) => t.startSample + t.pcm.length)) +
    12799;
  const tracks = first.value.map((frame) => ({
    ...frame,
    pcm: new Float32Array(length),
  }));
  function append(frames: Capture[]) {
    frames.forEach((f, i) => tracks[i].pcm.set(f.pcm, f.startSample));
  }
  append(first.value);
  for (const frames of blocks) append(frames);
  return tracks;
}
