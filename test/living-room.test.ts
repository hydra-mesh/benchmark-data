import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadDataset,
  simulateLivingRoom,
  livingRoomBlocks,
  livingRoomDevices,
} from "@hydra-mesh/benchmark-data";

const bank = await loadDataset("living-room-ir", { offline: true });
const source = (pcm: Float32Array, startSample = 0) => ({
  track: { pcm, startSample, sampleRateHz: 16000 },
});
test("all room impulses preserve travel time and per-distance level", () => {
  assert.equal(bank.cases.length, 21);
  for (const c of bank.cases) {
    const h = c.tracks[0].pcm;
    const peak = Math.max(...h.map(Math.abs)),
      sample = h.findIndex((x) => Math.abs(x) === peak);
    assert.equal(sample, c.metadata.peakSample);
    assert.ok(
      Math.abs(sample - (16000 * Number(c.metadata.radiusM)) / 343) < 1,
    );
    assert.equal(h.length, 12800);
  }
});
test("FFT overlap-add agrees with direct delayed impulses across hops, including the tail", () => {
  const samples = new Float32Array(2 * 16384 + 1);
  samples[0] = 0.5;
  samples[16383] = -0.25;
  samples[16384] = 0.125;
  samples[32768] = 0.75;
  const [result] = simulateLivingRoom([source(samples)], bank, [
    { id: "test", profile: "flat", response: "IR01" },
  ]);
  const h = bank.cases[0].tracks[0].pcm;
  assert.equal(result.pcm.length, samples.length + h.length - 1);
  for (let i = 0; i < result.pcm.length; i++) {
    const y =
      0.5 * (h[i] ?? 0) -
      0.25 * (h[i - 16383] ?? 0) +
      0.125 * (h[i - 16384] ?? 0) +
      0.75 * (h[i - 32768] ?? 0);
    assert.ok(Math.abs(y - result.pcm[i]) < 1e-6);
  }
});
test("four channels stay aligned and independent sources honour their own paths", () => {
  const frames = [
    ...livingRoomBlocks(
      [
        source(Float32Array.of(1)),
        {
          ...source(Float32Array.of(1), 20000),
          paths: { "laptop-left": "IR15" },
        },
      ],
      bank,
    ),
  ];
  assert.deepEqual(
    frames[0].map((t) => t.device),
    livingRoomDevices.map((d) => d.id),
  );
  assert.equal(frames[0][0].pcm.length, 16384);
  assert.equal(frames[1][0].startSample, 16384);
  assert.equal(frames[2][0].pcm.length, 32);
  const peak = (p: Float32Array) =>
    p.findIndex((x) => Math.abs(x) === Math.max(...p.map(Math.abs)));
  assert.equal(peak(frames[0][0].pcm.slice(0, 200)), 65);
  assert.equal(peak(frames[1][0].pcm.slice(3616, 3816)), 159);
  assert.throws(() => simulateLivingRoom([source(Float32Array.of(NaN))], bank));
  assert.throws(() =>
    simulateLivingRoom([source(Float32Array.of(1))], bank, [
      { id: "x", profile: "flat", response: "IR99" },
    ]),
  );
});
test("synthetic replay has two matching pairs, speech levels reverse between seats", async () => {
  const { cases } = await loadDataset("tabletop-living-room", {
    offline: true,
  });
  const [near, back] = cases;
  assert.equal(near.reference, back.reference);
  assert.equal(near.tracks[0].pcm.length, 172799);
  const energy = (n: number, s: number, e: number) =>
    near.tracks[n].pcm.slice(s, e).reduce((a, x) => a + x * x, 0);
  assert.ok(energy(0, 8000, 36000) > energy(1, 8000, 36000));
  assert.ok(energy(1, 36800, 61000) > energy(0, 36800, 61000));
});
