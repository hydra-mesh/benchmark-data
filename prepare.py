"""Rebuild v1 payloads, only from the fixed source list."""

import hashlib
import json
import re
import struct
import subprocess
import tarfile
import tempfile
from array import array
from pathlib import Path

from dataset import check, load, read, safe, validate
from fleurs import URL, records, sha, wav

CRD = "https://raw.githubusercontent.com/RevanthRameshkumar/CRD3/7fd4515eea411f0f9c5d0a03a8b6b8b2da464e81/data/cleaned%20data/"
LIB = "https://www.openslr.org/resources/12/dev-clean.tar.gz"
ESC = "https://raw.githubusercontent.com/karolpiczak/ESC-50/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6/audio/"


def download(cache, name, url, digest):
    p = safe(cache, name)
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["curl", "-fsSL", "--retry", "3", url, "-o", str(p)], check=True)
    with p.open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1024**2), b""):
            h.update(block)
    check(h.hexdigest() == digest, name)
    return p


def fusion(samples):
    # A and B dry utterances. Each mic gets a quieter delayed path from the far seat.
    n = max(len(samples[0]), len(samples[1]) + 4000) + 32
    for gains, delays in [((3, 1), (0, 4024)), ((1, 3), (32, 4000))]:
        track = array("i", [0]) * n
        for s, g, d in zip(samples, gains, delays):
            for j, x in enumerate(s):
                track[j + d] += x * g
        yield wav(array("h", (x // 4 for x in track)))


def render(name, cache):
    spec = json.loads(Path("sources.json").read_text())[name]
    if isinstance(spec, dict) and "partition" in spec:
        clips = {}
        for locale, ids in spec["ids"].items():
            part = spec["partition"]
            for f in (part + ".tsv", "audio/" + part + ".tar.gz"):
                k = locale + "-" + Path(f).name
                download(cache, k, URL + locale + "/" + f, spec["digests"][k])
            for i, meta, s, ref in records(cache, locale, ids, part):
                clips[i] = (meta, s, ref)
                yield (
                    (locale[:2] + "-" + i if name == "fleurs-smoke" else i),
                    [wav(s)],
                    ref,
                    dict(language=locale[:2], origins=["fleurs-" + i], upstream=meta),
                )
        for group, ids in spec.get("groups", {}).items():
            samples = sum((clips[i][1] for i in ids), array("h"))
            yield (
                group,
                [wav(samples)],
                b" ".join(clips[i][2] for i in ids),
                dict(
                    language=group[:2],
                    origins=["fleurs-" + i for i in ids],
                    segments=[len(clips[i][1]) for i in ids],
                ),
            )
    elif name == "room-pair":
        rows = []
        for i in spec:
            raw = Path("data/fleurs-smoke/1.0.0/" + i + ".wav").read_bytes()
            rows.append(array("h", (v for (v,) in struct.iter_unpack("<h", raw[44:]))))
        yield (
            "two-seats",
            list(fusion(rows)),
            None,
            dict(
                language="nl",
                origins=["fleurs-" + i for i in spec],
                speakers=["seat-A", "seat-B"],
            ),
        )
    elif name == "crd3-sizing":
        for k, d in spec.items():
            b = download(cache, k + ".json", CRD + k + ".json", d).read_bytes()
            text = " ".join(u for t in json.loads(b)["TURNS"] for u in t["UTTERANCES"])
            text = " ".join(re.sub(r"\[[^\]]*\]", " ", text).split())
            yield (
                k,
                [text.encode()],
                None,
                dict(language="en", words=len(text.split()), sourceSha256=d),
            )
    elif name == "libri-readers":
        p = download(cache, "libri.tar.gz", LIB, spec["sha256"])
        selected = set(spec["ids"])
        refs = {}
        audio = {}
        with tarfile.open(p, "r|gz") as tar:
            for t in tar:
                f = Path(t.name)
                if f.name.endswith(".trans.txt"):
                    for line in tar.extractfile(t).read().splitlines():
                        i, text = line.split(b" ", 1)
                        if i.decode() in selected:
                            refs[i.decode()] = text
                if f.suffix == ".flac" and f.stem in selected:
                    raw = tar.extractfile(t).read()
                    out = subprocess.run(
                        [
                            "ffmpeg",
                            "-loglevel",
                            "error",
                            "-f",
                            "flac",
                            "-i",
                            "pipe:0",
                            "-f",
                            "s16le",
                            "pipe:1",
                        ],
                        input=raw,
                        stdout=subprocess.PIPE,
                        check=True,
                    )
                    audio[f.stem] = (
                        sha(raw),
                        wav(
                            array(
                                "h",
                                (x for (x,) in struct.iter_unpack("<h", out.stdout)),
                            )
                        ),
                    )
        for i in sorted(selected):
            digest, b = audio[i]
            yield (
                i,
                [b],
                refs[i],
                dict(language="en", speaker=i.split("-")[0], sourceSha256=digest),
            )
    elif name == "esc-room":
        for f, d in spec.items():
            b = download(cache, "esc/" + f, ESC + f, d).read_bytes()
            yield f[:-4], [b], None, dict(sourceSha256=d)
    elif name == "peer-frames":
        for kind, n in [(1, k * 1024) for k in spec] + [
            (3, 131072),
            (4, 653),
            (6, 40960),
        ]:
            b = bytearray((31 * i + 17) % 256 for i in range(n))
            b[:5] = struct.pack(">BI", kind, 1)
            if kind == 4:
                b[5:13] = bytes(8)
            yield f"k{kind}-{n}", [bytes(b)], None, dict(kind=kind, sequence=1)
    elif name == "device-arrays":
        for n in spec:
            yield (
                "matrix-" + str(n),
                [
                    b"".join(struct.pack("<d", i % m / m) for i in range(n * n))
                    for m in (17, 19)
                ],
                None,
                dict(shape=[n, n], dtype="float64-le"),
            )
        yield "affine", [bytes(4096 * 4)], None, dict(shape=[4096], dtype="uint32-le")
    elif name == "nl-facts":
        for i, (prompt, answer) in enumerate(spec):
            yield (
                "scene-" + str(i),
                [prompt.encode()],
                answer.encode(),
                dict(language="nl"),
            )
    elif name == "brand-actions":
        raw = (cache / "corpus.json").read_bytes()
        check(sha(raw) == spec, name)
        for j, actions in enumerate(json.loads(raw)):
            yield f"trace-{j}", [json.dumps(actions).encode()], None, {}
    elif name == "clock-pair":
        waves = [
            wav(
                array(
                    "h",
                    (abs(i % p - p // 2) * (32768 // p) - 8192 for i in range(2560)),
                )
            )
            for p in spec
        ]
        yield (
            "cycles",
            waves,
            None,
            dict(language="en", nonSpeech=True, ppm=[-100, 100], packetSamples=320),
        )
    elif name == "placement":
        for j, (tokens, devices, expected) in enumerate(spec["events"]):
            scenario = dict(
                tokens=tokens,
                devices=[spec["devices"][d] for d in devices],
                layout=spec["layout"],
                extraReserveMiB=800,
            )
            yield (
                "event-" + str(j),
                [json.dumps(scenario, sort_keys=True).encode()],
                str(expected).encode(),
                {},
            )
    elif name == "nl-scenes":
        import ast

        for file, digest in spec.items():
            raw = (cache / file).read_bytes()
            check(sha(raw) == digest, file)
            text = raw.decode()
            if file == "cases.mjs":
                for i, t, facts in re.findall(
                    r"id: '(\w+)',\s+transcript:\s+'([^']+)',\s+facts: (\[.*?\])", text
                ):
                    yield (
                        i,
                        [t.encode()],
                        json.dumps(
                            ast.literal_eval(facts), ensure_ascii=False
                        ).encode(),
                        dict(language="nl"),
                    )
            else:
                t = " ".join(re.findall(r"^  '(.+)',", text.split("].join")[0], re.M))
                targets = {
                    k: ast.literal_eval(v)
                    for k, v in re.findall(r"  (compact|full): (\[.*?\])", text)
                }
                yield (
                    "detail",
                    [t.encode()],
                    json.dumps(targets, ensure_ascii=False).encode(),
                    dict(language="nl"),
                )
    elif name == "fleurs-balanced":
        import math

        root = Path("data/fleurs-paired/1.0.0")
        for c in load(root / "manifest.json")["cases"]:
            if "segments" not in c:
                continue
            raw = read(root, c["inputs"][0])[44:]
            out = array("h")
            pos = 0
            for n in c["segments"]:
                values = [
                    v for (v,) in struct.iter_unpack("<h", raw[pos : pos + n * 2])
                ]
                pos += n * 2
                factor = (
                    spec["targetRms"]
                    * 32768
                    / math.sqrt(sum(x * x for x in values) / n)
                )
                out.extend(round(x * factor) for x in values)
            yield (
                c["id"],
                [wav(out)],
                read(root, c["reference"]),
                dict(
                    language=c["language"], origins=c["origins"], segments=c["segments"]
                ),
            )
    elif name == "silence":
        yield "zero-12s", [wav(array("h", [0]) * 192000)], None, dict(language="nl")
    else:
        raise ValueError(name)


def prepare(name, version, local=None):
    check(
        (local is not None) == (name in ("nl-scenes", "brand-actions")),
        "Supply a local directory only for nl-scenes or brand-actions",
    )
    if (
        name == "fleurs-balanced"
        and not Path("data/fleurs-paired/1.0.0/nl1-0.wav").exists()
    ):
        prepare("fleurs-paired", version)
    validate()
    item = next(
        i
        for i in load(Path("catalog.json"))["datasets"]
        if (name, version) == (i["id"], i["version"])
    )
    p = safe(Path("."), item["manifest"])
    cases = {c["id"]: c for c in load(p)["cases"]}
    with tempfile.TemporaryDirectory() as tmp:
        for i, inputs, ref, meta in render(name, Path(local or tmp)):
            c = cases.pop(i)
            check(all(c[k] == v for k, v in meta.items()), i)
            for f, b in zip(
                c["inputs"] + [c["reference"]], inputs + [ref], strict=True
            ):
                if f is None and b is None:
                    continue
                check(len(b) == f["bytes"] and sha(b) == f["sha256"], i)
                dest = safe(p.parent, f["path"])
                dest.parent.mkdir(parents=True, exist_ok=True)
                if dest.exists():
                    check(dest.read_bytes() == b, dest)
                else:
                    with dest.open("xb") as handle:
                        handle.write(b)
    check(not cases, name)
    validate(target=(name, version))


if __name__ == "__main__":
    import sys

    prepare(*sys.argv[1:])
