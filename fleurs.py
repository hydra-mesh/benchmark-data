"""Reconstruct selected recordings from verified Google FLEURS archives."""

import hashlib
import io
import struct
import subprocess
import sys
import tarfile
import wave
from array import array
from pathlib import Path

REV = "70bb2e84b976b7e960aa89f1c648e09c59f894dd"
URL = "https://huggingface.co/datasets/google/fleurs/resolve/" + REV + "/data/"


def sha(b):
    return hashlib.sha256(b).hexdigest()


def pcm(raw):
    if (
        raw[:4] != b"RIFF"
        or raw[8:16] != b"WAVEfmt "
        or struct.unpack_from("<HHI", raw, 20) != (3, 1, 16000)
        or raw[50:54] != b"data"
        or len(raw) != 58 + struct.unpack_from("<I", raw, 54)[0]
    ):
        raise ValueError("unexpected FLEURS WAV")
    return array(
        "h",
        (
            max(-32768, min(32767, round(x * 32768)))
            for (x,) in struct.iter_unpack("<f", raw[58:])
        ),
    )


def wav(samples):
    out = io.BytesIO()
    if sys.byteorder != "little":
        samples = samples[:]
        samples.byteswap()
    with wave.open(out, "wb") as w:
        w.setparams((1, 2, 16000, 0, "NONE", "NONE"))
        w.writeframes(samples.tobytes())
    return out.getvalue()


def records(cache, locale, ids, split="test"):
    files = []
    for part in [split + ".tsv", "audio/" + split + ".tar.gz"]:
        f = cache / (locale + "-" + Path(part).name)
        if not f.exists():
            subprocess.run(
                [
                    "curl",
                    "-fsSL",
                    "--retry",
                    "3",
                    URL + locale + "/" + part,
                    "-o",
                    str(f),
                ],
                check=True,
            )
        files.append(f)
    rows = {
        r[1][:-4]: r
        for r in (
            line.split("\t")
            for line in files[0].read_text(encoding="utf8").splitlines()
        )
    }
    todo = set(ids)
    with tarfile.open(files[1], "r|gz") as archive:
        for t in archive:
            i = Path(t.name).stem
            if i in todo and t.isfile() and t.name.endswith(".wav"):
                raw = archive.extractfile(t).read()
                samples = pcm(raw)
                r = rows[i]
                if int(r[5]) != len(samples):
                    raise ValueError(i)
                yield (
                    i,
                    dict(
                        locale=locale,
                        partition=split,
                        prompt=r[0],
                        recording=i,
                        sourceSha256=sha(raw),
                        genderLabel=r[6],
                    ),
                    samples,
                    r[2].encode(),
                )
                todo.remove(i)
                if not todo:
                    break
    if todo:
        raise ValueError(todo)
