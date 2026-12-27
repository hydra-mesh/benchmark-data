# Changelog

## Unreleased

- Rebuild AMI overlap annotations with TypeScript and verify the result in the manual workflow.
- Test browser imports in Chromium, Firefox and WebKit. Preserve the tested package for release.
- Upgrade the development toolchain to TypeScript 7 and GitHub Actions checkout and setup-node v7.

- Add `ami-overlap` 1.0.0 with speaker, segment and word times for eight shared
  AMI evaluation excerpts. The existing audio manifests and references are unchanged.

## 1.0.0

First stable GitHub release of `@hydra-mesh/benchmark-data` for Node.js 22.18+ and browsers.

- Load versioned inputs and references from 40 dataset versions, including an offline Dutch and English FLEURS set.
- Replay synchronized microphones and simulate laptop and phone recordings with room impulse responses.
- Stream long prepared WAVs with `iterateSpeechBlocks` and inspect or trim the Node cache with `cacheInfo` and `pruneCache`.
- Verify source hashes, reject conflicting manifest paths and retry transient network failures with per-attempt deadlines.
- Check TypeScript compatibility, package installation, coverage and memory budgets in CI.

Install the attached tarball as a development dependency or pin Git tag `v1.0.0`.
The [library license](https://github.com/hydra-mesh/benchmark-data/blob/v1.0.0/LICENSE)
covers original software and documentation. [Dataset terms and attribution](https://github.com/hydra-mesh/benchmark-data/blob/v1.0.0/data/README.md)
apply separately. External recordings are prepared on demand. No runtime dependency on Hydra production libraries is required.
