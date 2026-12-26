# Contributing to benchmark-data

Use English for code, tests and pull requests. Keep usage guidance in the README
beside the relevant code or data. Add a regression test for every bug fix.

## Check a change

Use Node.js 22.18 or 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run validate
CHROMIUM=/usr/bin/chromium npm run test:browser
npm run test:consumer
npm run check
```

Set CHROMIUM to a local Chrome or Chromium executable. The browser test serves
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
