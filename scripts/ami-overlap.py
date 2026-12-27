"""Rebuild ami-overlap 1.0.0 from the pinned AMI manual annotations only."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from xml.etree import ElementTree
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ID = "{http://nite.sourceforge.net/}id"
ARCHIVE = "AMICorpusAnnotations/ami_public_manual_1.6.2.zip"


def words(archive, case):
    """Match NITE segment ranges to lexical tokens on the clip's sample clock."""
    offset = case["sourceStartSample"]
    samples = case["inputs"][0]["samples"]
    for speaker in "ABCD":
        stem = f"{case['recordingId']}.{speaker}"
        segments = {}
        for segment in ElementTree.fromstring(archive.read(f"segments/{stem}.segments.xml")):
            for child in segment:
                ids = re.findall(r"id\(([^)]+)\)", child.attrib["href"])
                first, last = (int(key.split(".words")[1]) for key in (ids[0], ids[-1]))
                for i in range(first, last + 1):
                    key = f"{stem}.words{i}"
                    if key in segments:
                        raise ValueError(f"Ambiguous segment for {key}")
                    segments[key] = segment.attrib[ID]
        for word in ElementTree.fromstring(archive.read(f"words/{stem}.words.xml")):
            if word.tag != "w" or word.get("punc") == "true":
                continue
            start, end = (round(float(word.attrib[k]) * 16000) - offset
                          for k in ("starttime", "endtime"))
            if start >= samples or end <= 0:
                continue
            if not (0 <= start < end <= samples and word.text):
                raise ValueError(f"Invalid or clipped token {word.attrib[ID]}")
            yield dict(speaker=speaker, segment=segments[word.attrib[ID]],
                       startSample=start, endSample=end, text=word.text)


def build(archive, output, digest):
    """Require the same overlap annotations in both immutable audio datasets."""
    parents = {}
    clips = {}
    for name in ("ami-array", "ami-headsets"):
        raw = (ROOT / f"data/{name}/1.0.0/manifest.json").read_bytes()
        source = json.loads(raw)
        parents[name] = dict(version="1.0.0", manifestSha256=sha256(raw).hexdigest())
        clips[name] = {c["id"]: c for c in source["cases"] if c["condition"] == "overlap"}
    if clips["ami-array"].keys() != clips["ami-headsets"].keys():
        raise ValueError("Unpaired overlap cases")
    cases = []
    for key, case in clips["ami-array"].items():
        tokens = sorted(words(archive, case), key=lambda w: w["startSample"])
        activity = [[w["speaker"], w["startSample"], w["endSample"]] for w in tokens]
        shared = ("id", "language", "split", "origins", "recordingId", "sourceStartSample")
        metadata = {k: case[k] for k in shared}
        samples = case["inputs"][0]["samples"]
        for dataset in clips.values():
            other = dataset[key]
            if (other["wordActivity"] != activity or other["split"] != "evaluation"
                    or any(other[k] != metadata[k] for k in shared)
                    or any((t["sampleRateHz"], t["startSample"], t["samples"]) !=
                           (16000, 0, samples) for t in other["inputs"])):
                raise ValueError(f"Audio alignment mismatch for {key}")
        payload = ("[\n  " + ",\n  ".join(map(json.dumps, tokens)) + "\n]\n").encode()
        path = f"{key}.json"
        (output / path).write_bytes(payload)
        file = dict(path=path, sha256=sha256(payload).hexdigest(), bytes=len(payload))
        cases.append(dict(**metadata, samples=samples, inputs=[file], reference=None))
    manifest = dict(schemaVersion=1, id="ami-overlap", version="1.0.0",
                    task="speech-annotations", external=False, sampleRateHz=16000,
                    source=source["annotationSource"], revision="AMI public manual annotations 1.6.2",
                    sourceSha256=digest, license=source["license"], licenseUrl=source["licenseUrl"],
                    attribution=source["attribution"],
                    transformation="Extract lexical tokens without punctuation tags. Retain NITE segment IDs. Round times to 16 kHz samples relative to each excerpt.",
                    audioDatasets=parents, cases=cases)
    (output / "manifest.json").write_bytes((json.dumps(manifest, indent=2) + "\n").encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path, help="A new directory")
    args = parser.parse_args()
    data = args.archive.read_bytes()
    digest = sha256(data).hexdigest()
    if digest != json.loads((ROOT / "sources.json").read_bytes())["ami"][ARCHIVE]:
        parser.error("Unexpected AMI archive SHA-256")
    with ZipFile(BytesIO(data)) as archive:
        args.output.mkdir(parents=True)
        build(archive, args.output, digest)
