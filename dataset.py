"""Run from the root of a pinned checkout. Python 3.10+."""

import hashlib
import io
import json
import re
import sys
import wave
from pathlib import Path


def check(ok, label):
    if not ok:
        raise ValueError(label)


def safe(base, name):
    check(
        re.fullmatch(
            r"[A-Za-z0-9_][A-Za-z0-9_.-]*(?:/[A-Za-z0-9_][A-Za-z0-9_.-]*)*", name
        ),
        name,
    )
    p = base / name
    check(p.resolve() == base.resolve() / name, name)
    return p


def metadata(base, f):
    safe(base, f["path"])
    check(
        re.fullmatch("[a-f0-9]{64}", f["sha256"])
        and type(f["bytes"]) is int
        and f["bytes"] >= 0,
        f["path"],
    )


def read(base, f):
    b = safe(base, f["path"]).read_bytes()
    check(
        type(f["bytes"]) is int
        and len(b) == f["bytes"]
        and hashlib.sha256(b).hexdigest() == f["sha256"],
        f["path"],
    )
    return b


def load(p):
    d = json.loads(p.read_bytes())
    check(type(d["schemaVersion"]) is int and d["schemaVersion"] == 1, p)
    return d


def validate(root=Path("."), target=None):
    seen = set()
    splits = {}
    found = False
    entries = load(safe(root, "catalog.json"))["datasets"]
    check(entries, "empty catalog")
    for item in entries:
        key = item["id"], item["version"]
        check(
            key not in seen
            and all(re.fullmatch("[A-Za-z0-9_][A-Za-z0-9_.-]*", v) for v in key),
            key,
        )
        seen.add(key)
        p = safe(root, item["manifest"])
        m = load(p)
        check(key == (m["id"], m["version"]) and m["cases"], p)
        verify = target == key or (target is None and not m.get("external"))
        if verify:
            found = True
        check(
            isinstance(m.get("external", False), bool)
            and all(
                isinstance(m[x], str) and m[x]
                for x in ("task", "source", "revision", "license")
            ),
            p,
        )
        ids = set()
        for c in m["cases"]:
            k = c["id"]
            check(
                re.fullmatch("[A-Za-z0-9_][A-Za-z0-9_.-]*", k)
                and k not in ids
                and isinstance(c["inputs"], list)
                and c["inputs"]
                and isinstance(c["origins"], list)
                and c["origins"]
                and all(isinstance(o, str) and o for o in c["origins"]),
                k,
            )
            ids.add(k)
            split = c["split"]
            check(split in ("smoke", "tuning", "evaluation"), k)
            ref = c["reference"]
            audio = m["task"] in (
                "speech-transcription",
                "audio-fusion",
                "environmental-audio",
            )
            rate = 44100 if m["task"] == "environmental-audio" else 16000
            if audio and rate == 16000:
                check(c["language"] in ("nl", "en"), k)
                check(
                    len(c["inputs"])
                    == (1 if m["task"] == "speech-transcription" else 2),
                    k,
                )
            for origin in c["origins"] + [f["sha256"] for f in c["inputs"]]:
                used = splits.setdefault(origin, set())
                used.add(split)
                check(len(used) == 1, origin)
            end = []
            for f in c["inputs"]:
                metadata(p.parent, f)
                if audio:
                    check(
                        type(f["startSample"]) is int
                        and f["startSample"] >= 0
                        and type(f["sampleRateHz"]) is int
                        and f["sampleRateHz"] == rate
                        and type(f["samples"]) is int
                        and f["samples"] > 0
                        and f.get("bits", 16) == 16
                        and f.get("channels", 1) == 1,
                        k,
                    )
                    end.append(f["samples"] + f["startSample"])
                if verify:
                    b = read(p.parent, f)
                    if audio:
                        check(
                            len(b) >= 44
                            and int.from_bytes(b[4:8], "little") == len(b) - 8,
                            k,
                        )
                        with wave.open(io.BytesIO(b), "rb") as w:
                            check(
                                w.getparams()[:4] == (1, 2, rate, f["samples"])
                                and len(w.readframes(f["samples"])) == 2 * f["samples"],
                                k,
                            )
            if audio:
                check(
                    min(end) > max(f["startSample"] for f in c["inputs"])
                    and min(f["startSample"] for f in c["inputs"]) == 0,
                    k,
                )
            if "segments" in c:
                check(
                    sum(c["segments"]) == f["samples"]
                    and len(c["segments"]) == len(c["origins"])
                    and all(type(n) is int and n > 0 for n in c["segments"]),
                    k,
                )
            if ref is not None:
                metadata(p.parent, ref)
                if verify:
                    text = read(p.parent, ref).decode("utf8")
                    check(text.strip() and "\x00" not in text, k)
        if verify:
            print(*key, len(ids), p, hashlib.sha256(p.read_bytes()).hexdigest())
    check(found, target)


if __name__ == "__main__":
    validate(target=tuple(sys.argv[1:]) or None)
