import contextlib
import hashlib
import io
import json
import shutil
import tempfile
import unittest
import wave
from pathlib import Path

from dataset import load, validate
from prepare import render


class Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.catalog = load(Path("catalog.json"))
        self.catalog["datasets"] = [self.catalog["datasets"][0]]
        self.p = self.root / self.catalog["datasets"][0]["manifest"]
        shutil.copytree(
            Path(self.catalog["datasets"][0]["manifest"]).parent, self.p.parent
        )
        self.m = load(self.p)
        self.c = self.m["cases"][0]
        self.f = self.c["inputs"][0]

    def run_check(self):
        (self.root / "catalog.json").write_text(json.dumps(self.catalog))
        self.p.write_text(json.dumps(self.m))
        with contextlib.redirect_stdout(io.StringIO()):
            validate(self.root)

    def bad(self):
        with self.assertRaises(
            (ValueError, FileNotFoundError, wave.Error, UnicodeError)
        ):
            self.run_check()

    def test_paths(self):
        for path in ["/tmp/file", "../x", "x/../../a", "C:/folder", "a\\b", "./x"]:
            self.f["path"] = path
            with self.assertRaises(ValueError):
                self.run_check()
        (self.p.parent / "link").symlink_to(self.root)
        self.f["path"] = "link/test"
        with self.assertRaises(ValueError):
            self.run_check()
        self.catalog["datasets"][0]["manifest"] = "../outside"
        self.bad()

    def test_missing_and_corrupt(self):
        self.run_check()
        p = self.p.parent / self.f["path"]
        p.write_bytes(p.read_bytes()[:-1] + b"X")
        self.bad()
        p.unlink()
        self.bad()

    def test_duplicates(self):
        self.catalog["datasets"] *= 2
        self.bad()
        self.catalog["datasets"].pop()
        self.m["cases"].append(self.c)
        self.bad()

    def test_overlap(self):
        other = self.m["cases"][1]
        other.update(split="evaluation", origins=self.c["origins"])
        self.bad()
        other.update(origins=["other"], inputs=[self.f])
        self.bad()

    def test_audio(self):
        for k, v in [
            ("startSample", -1),
            ("startSample", 1),
            ("samples", 7),
            ("sampleRateHz", 44100),
        ]:
            old = self.f[k]
            self.f[k] = v
            self.bad()
            self.f[k] = old
        p = self.p.parent / self.f["path"]
        b = bytearray(p.read_bytes())
        b[24:28] = (8000).to_bytes(4, "little")
        p.write_bytes(b)
        self.f["sha256"] = hashlib.sha256(b).hexdigest()
        self.bad()

    def test_reference(self):
        r = self.c["reference"]
        for b in [b" ", b"\xff", b"\0"]:
            (self.p.parent / r["path"]).write_bytes(b)
            r.update(bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
            self.bad()

    def test_rebuild(self):
        for entry in load(Path("catalog.json"))["datasets"]:
            m = load(Path(entry["manifest"]))
            if m.get("external") or m["id"].startswith("fleurs"):
                continue
            for c, (i, inputs, ref, _) in zip(
                m["cases"], render(m["id"], self.root), strict=True
            ):
                self.assertEqual(i, c["id"])
                for f, b in zip(
                    c["inputs"] + [c["reference"]], inputs + [ref], strict=True
                ):
                    self.assertEqual(
                        f and f["sha256"], b and hashlib.sha256(b).hexdigest()
                    )

    def test_schemas(self):
        try:
            import jsonschema
        except ImportError:
            self.skipTest("install jsonschema for structural tests")
        catalog = load(Path("catalog.json"))
        jsonschema.validate(
            catalog, json.loads(Path("schemas/catalog.schema.json").read_text())
        )
        schema = json.loads(Path("schemas/manifest.schema.json").read_text())
        for d in catalog["datasets"]:
            jsonschema.validate(load(Path(d["manifest"])), schema)
