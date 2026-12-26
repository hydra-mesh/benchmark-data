import { wav } from "./audio.js";
import { check, type Case, type Track } from "../core.js";
import {
  livingRoomDevices,
  simulateLivingRoom,
  type RoomInput,
} from "../living-room.js";
import { turns, duration } from "../table.js";

type Output = { inputs: Buffer[]; reference?: Buffer };
type Parent = (id: string, ids: string[]) => Promise<Output[]>;
const impulses = Array.from(
  { length: 21 },
  (_, i) => "IR" + String(i + 1).padStart(2, "0"),
);
const positions = (
  left: string,
  right: string,
  backLeft: string,
  backRight: string,
) => ({
  "laptop-left": left,
  "phone-right": right,
  "laptop-back": backLeft,
  "phone-back": backRight,
});
export const seatPaths = {
  A: positions("IR01", "IR21", "IR11", "IR20"),
  B: positions("IR15", "IR07", "IR16", "IR11"),
};
export const effectPaths = {
  dice: positions("IR08", "IR14", "IR10", "IR12"),
  dog: positions("IR15", "IR07", "IR16", "IR11"),
  fan: positions("IR08", "IR21", "IR03", "IR12"),
};
function track(b: Buffer, startSample = 0): Track {
  check(
    b.toString("ascii", 36, 40) === "data" && b.readUInt32LE(24) === 16000,
    "Expected canonical 16 kHz WAV",
  );
  return {
    startSample,
    sampleRateHz: 16000,
    pcm: Float32Array.from(
      { length: (b.length - 44) / 2 },
      (_, i) => b.readInt16LE(44 + 2 * i) / 32768,
    ),
  };
}
async function scripted(busy: boolean, parent: Parent) {
  const lines = await parent(
    "tabletop-lines",
    turns.map((t) => t.id),
  );
  const inputs: RoomInput[] = turns.map((t, i) => ({
    track: track(lines[i].inputs[0], t.startSample),
    paths: seatPaths[t.seat],
  }));
  if (busy) {
    const [dice, dog, fan] = await parent("tabletop-noise", [
      "dice",
      "dog",
      "fan",
    ]);
    inputs.push(
      {
        track: track(dice.inputs[0], 93600),
        gain: 0.55,
        paths: effectPaths.dice,
      },
      {
        track: track(dog.inputs[0], 43200),
        gain: 0.88,
        paths: effectPaths.dog,
      },
      { track: track(fan.inputs[0]), gain: 0.75, paths: effectPaths.fan },
    );
  }
  // Match the ten-second playback window even without the fan.
  inputs.push({
    track: {
      startSample: duration - 1,
      sampleRateHz: 16000,
      pcm: new Float32Array(1),
    },
  });
  return {
    inputs,
    reference: Buffer.from(
      lines.map((l) => l.reference!.toString("utf8")).join(" "),
    ),
  };
}
export async function lounge(id: string, cases: Case[], parent: Parent) {
  const ir = await parent("living-room-ir", impulses);
  const bank = {
    manifest: { task: "impulse-response" },
    cases: ir.map((r, i) => ({
      id: impulses[i],
      tracks: [track(r.inputs[0])],
    })),
  };
  const results: Output[] = [];
  let last = "",
    source: { inputs: RoomInput[]; reference?: Buffer } | undefined;
  for (const c of cases) {
    const key = c.id.replace(/-(near|back)$/, "");
    if (key !== last || !source) {
      if (id === "dnd-living-room") {
        const [row] = await parent("dnd-live", [key]);
        source = { inputs: [{ track: track(row.inputs[0]) }] };
      } else source = await scripted(key === "busy", parent);
      last = key;
    }
    const devices = c.id.endsWith("-near")
      ? livingRoomDevices.slice(0, 2)
      : livingRoomDevices.slice(2);
    const captures = simulateLivingRoom(source.inputs, bank, devices);
    results.push({
      inputs: captures.map((t) => wav(t.pcm.length, (i) => t.pcm[i] * 32768)),
      reference: source.reference,
    });
  }
  return results;
}
