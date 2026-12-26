# benchmark-data

Versioned benchmark inputs. From a pinned checkout with Python 3.10+ run

    python3 dataset.py fleurs-smoke 1.0.0

Use the checkout as local catalog root. Paths in each manifest resolve beside it.
Pin the commit, version and printed manifest SHA-256. No runtime dependency.
Scores and runners belong in [integration-tests](https://github.com/hydra-mesh/integration-tests).

Eight real test recordings (4 Dutch and 4 US English) from
[Google FLEURS](https://huggingface.co/datasets/google/fleurs/tree/70bb2e84b976b7e960aa89f1c648e09c59f894dd),
Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Selection from [transcription](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/fixtures.py).
Previously benchmarked, reserved for smoke checks. Literal UTF-8 raw transcription
(TSV column 3, not the normalized column 4 used in the original demo).
Float32 converted to mono 16 kHz PCM16 by rounding ×32768 and saturating,
without gain changes, trimming or resampling. No speaker identities supplied.
