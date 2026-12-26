# @hydra-mesh/benchmark-data

[![Collection](https://github.com/hydra-mesh/benchmark-data/actions/workflows/validate.yml/badge.svg)](https://github.com/hydra-mesh/benchmark-data/actions/workflows/validate.yml)

Versioned test inputs for Hydra libraries in Node.js and browsers. Load speech,
simulate microphones around a table, or replay fixtures for language models,
device profiling, storage and networking. [Integration tests](https://github.com/hydra-mesh/integration-tests)
own the models, measurements and scores.

## Try a Dutch recording

Use Node.js 22.18+ and install the library as a development dependency.

```sh
npm install -D git+https://github.com/hydra-mesh/benchmark-data.git#v1.0.0
```

```ts
import { loadSpeech } from "@hydra-mesh/benchmark-data";

const [clip] = await loadSpeech({ language: "nl", limit: 1, offline: true });
console.log(clip.id, clip.pcm.length / clip.sampleRateHz, clip.reference);
```

The embedded FLEURS set contains four Dutch and four English clips. Each
clip has mono 16 kHz PCM and a verbatim transcript. In Node.js, requesting an
external dataset can download and cache verified files. Check its terms first.

## Explore the collection

| Goal | Start here |
| --- | --- |
| Stream PCM, use a browser or prepare files locally | [TypeScript API and CLI](src/README.md) |
| Choose inputs, check sizes and review source rights | [Dataset guide](data/README.md) · [JSON catalog](catalog.json) |
| Hear a D&D session through simulated laptops and phones | [Living room examples](examples/README.md) |
| Reproduce a run with a pinned commit, version and hash | [Schema contract](schemas/README.md) |
| Trace source repositories and exclusions | [Inventory](inventory/README.md) · [Source hashes](sources.json) |

For half-hour WAVs, use [block replay](src/README.md#lange-opnamen-met-beperkt-geheugen).
Node callers can [inspect and trim the download cache](src/README.md#downloads-en-cachebeheer-in-nodejs).

## Develop

```sh
npm ci
npm test
npm run validate
```

See [Contributing](CONTRIBUTING.md) for browser and package checks,
[Security](SECURITY.md) for reporting and [Changes](CHANGELOG.md) for updates.

## License

The library code and original documentation are [MIT licensed](LICENSE).
Recordings, transcripts, dictionaries, fixtures and derived datasets retain
their own terms. See the [dataset guide](data/README.md), individual manifests
and [third-party notices](licenses/) before use or redistribution.
