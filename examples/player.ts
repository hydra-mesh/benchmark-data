declare const scenes: string[][];
const scene = document.querySelector("select")!,
  seek = document.querySelector("input")!,
  clock = document.querySelector("output")!;
const buttons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("#room button,#original"),
);
const play = document.querySelector<HTMLButtonElement>("#play")!;
const labels = buttons
  .slice(0, 4)
  .map((b) => b.querySelector("small")!.textContent);
let context: AudioContext | undefined,
  selected = 0,
  base = 0,
  offset = 0;
let nodes: { src: AudioBufferSourceNode; gain: GainNode }[] = [];
let samples: Float32Array[] = [];
function choose(i: number) {
  selected = i;
  buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
  nodes.forEach(({ gain }, j) =>
    gain.gain.setTargetAtTime(i === j ? 1 : 0, context!.currentTime, 0.006),
  );
}
function time() {
  return nodes.length ? Math.max(0, context!.currentTime - base) : offset;
}
function stop() {
  offset = time();
  for (const { src, gain } of nodes) {
    src.stop();
    src.disconnect();
    gain.disconnect();
  }
  nodes = [];
  play.textContent = "Afspelen";
}
function start() {
  const ctx = (context ??= new AudioContext());
  void ctx.resume();
  if (offset >= Number(seek.max)) offset = 0;
  const when = ctx.currentTime + 0.04;
  base = when - offset;
  nodes = samples.map((pcm, i) => {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = ctx.createBuffer(1, pcm.length, 16000);
    src.buffer.getChannelData(0).set(pcm);
    gain.gain.value = selected === i ? 1 : 0;
    src.connect(gain).connect(ctx.destination);
    src.start(when, offset);
    return { src, gain };
  });
  play.textContent = "Pauze";
}
function load() {
  stop();
  offset = 0;
  const index = scene.selectedIndex;
  samples = scenes[index].map((encoded) => {
    const bytes = Uint8Array.from(atob(encoded), (s) => s.charCodeAt(0));
    return Float32Array.from(new Int16Array(bytes.buffer), (x) => x / 32768);
  });
  seek.max = String(samples[0].length / 16000);
  buttons[4].hidden = index !== 0;
  labels.forEach(
    (s, i) =>
      (buttons[i].querySelector("small")!.textContent =
        index === 0
          ? s
          : ["Dicht bij A", "Dicht bij B", "Linksachter", "Rechtsachter"][i]),
  );
  document.querySelector("#table")!.textContent =
    index === 0 ? "Eén monobron" : "Speler A　·　Speler B";
  document.querySelector("#info")!.textContent =
    index === 0
      ? "Alle stemmen komen uit dezelfde opname. Vergelijk elke virtuele microfoon met de originele mix."
      : "A zegt ‘Mijn beurt’. B antwoordt ‘Attack roll’. Vergelijk de linker laptop met de rechter telefoon.";
  choose(Math.min(selected, 3));
}
buttons.forEach((b, i) => (b.onclick = () => choose(i)));
play.onclick = () => (nodes.length ? stop() : start());
scene.onchange = load;
seek.oninput = () => {
  const playing = nodes.length > 0;
  stop();
  offset = Number(seek.value);
  if (playing) start();
};
function draw() {
  if (time() >= Number(seek.max) && nodes.length) {
    stop();
    offset = 0;
  }
  seek.value = String(time());
  clock.value = time().toFixed(1) + " / " + Number(seek.max).toFixed(1) + " s";
  requestAnimationFrame(draw);
}
load();
draw();
