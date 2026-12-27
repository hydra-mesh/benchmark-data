# Contributing to benchmark-data

Use TypeScript for library code, examples, tests, generators and maintenance
scripts. Keep the toolchain free of Python. Keep generated JavaScript and
type declarations in dist. CI rejects Python files outside dataset payloads.

Use English for code, tests and pull requests. Keep usage guidance in the README
beside the relevant code or data. Add a regression test for every bug fix.

## Check a change

Use a full Git checkout with tags, Node.js 22.18 or 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run validate
CHROMIUM=/usr/bin/chromium npm run test:browser
npx --no-install playwright-core install --with-deps firefox webkit
npm run test:extended
npm run test:consumer
npm run check
```

Set CHROMIUM to a local Chrome or Chromium executable. The extended tests
run the same scenarios in Firefox and WebKit. The browser test serves
fixtures through an offline virtual origin. The consumer check installs a packed
tarball in a temporary project and needs npm registry access.

Edit TypeScript in [src](src/README.md). Node-only downloaders and decoders live
in [recipes](src/recipes/). Keep browser imports free of Node dependencies.
Run `npm run build` and commit the resulting JS and declarations in dist so Git
installs work without a build step. The final check compares dist against HEAD.
Run it after committing. Update [the changelog](CHANGELOG.md) for user-facing changes.

## Add a dataset

1. Choose a new ID or version. Keep released manifests and files immutable.
   Record the upstream revision, source IDs, credits, permissions, transforms,
   hashes, split and shared origins in the [manifest](schemas/README.md).
   Never use model output as ground truth. Keep related samples in one split.
2. Register the manifest in [catalog.json](catalog.json) and update the
   [dataset table](data/README.md). Count each file path once per manifest.
   Check privacy and redistribution rights before committing any payload.
3. For small cleared fixtures, explicitly stage reviewed files by name with
   `git add -f -- <path>` and update package.json files. Other payloads are
   ignored by default. For external data add a recipe, pinned digests in
   [sources.json](sources.json) and a manual workflow option when permitted.
4. Test failure cases and repeat preparation in a clean checkout. Use the
   [Collection workflow](https://github.com/hydra-mesh/benchmark-data/actions/workflows/validate.yml)
   for an explicit external check. Report the commit, ID, version, split and
   manifest hash to the integration runner.

Review lockfile changes and run `npm audit` when updating dependencies. Pin
GitHub Actions to reviewed commit hashes and keep workflow permissions minimal.
Run `actionlint` after changing [the workflow](.github/workflows/validate.yml).
Use the manual ami-overlap check to reproduce all annotation files from the
pinned ZIP and compare the directory byte for byte.

## Quality gates

- `npm run test:coverage` on Node 24 measures loaded library JS with the Node
  test runner. Minimum coverage is 75% of lines, 88% of branches and 82% of
  functions. The CLI and live upstream downloads have separate checks.
- `npm run test:performance` measures wall time and process peak RSS for the
  embedded clips (10 s, 256 MiB) and a sparse 2 GiB WAV (120 s, 512 MiB).
  The large synthetic input is temporary. Timing excludes fixture generation.
- `npm run test:large` uses prepared data offline (180 s, 512 MiB). Set
  HYDRA_DATA_ROOT to a prepared checkout. Review the [terms](data/README.md)
  before preparing each of mls-nl, mls-nl-3991, mls-nl-4626, dnd-long,
  dnd-live and dnd-originals at 1.0.0. The test streams the half-hour WAVs,
  loads shorter clips individually and verifies full MP3s without decoding them.
- `npm run check:api` requires the full Git history and tags. It type-checks
  both public entry points against the latest stable tag in the current major.
  The initial 1.x baseline is commit 0e7a8d5. Add behavioral regression tests
  for changes to timing, error handling or returned content.

## Release a stable version

Use a patch for compatible fixes, a minor for additive features and a major
for incompatible contracts. Dataset versions are independent. For a new major,
document migration steps and review the new baseline. Run the quality gates,
update package.json and the lockfile together, and add notes under a
`## X.Y.Z` heading in CHANGELOG.md. Use the exact main commit subject
`Release vX.Y.Z` only when publication is intended.

The package job saves the exact tarball installed by the consumer test.
After all checks pass, the release job verifies the checksums, release notes
and current main SHA. Only this job receives write access. It publishes the
tested tarball and SHA256SUMS for the tarball, catalog, source index and manifests.
Existing tags are never replaced. There is no npm registry publication.
Dependabot proposes weekly npm and Actions updates for review.
