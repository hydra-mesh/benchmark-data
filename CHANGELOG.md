# Changelog

## Unreleased

- Added Node cache inspection, budget-based cleanup and bounded WAV replay.
- Coalesce concurrent source downloads and enforce cancellable per-attempt deadlines.
- Gate API compatibility, test coverage, large-file replay and versioned GitHub releases in CI.

- Added an MIT license for the library and original documentation. Dataset terms remain unchanged.
- Grouped Node preparation recipes and reorganized tests. Public imports and dataset paths are unchanged.
- Reject conflicting hashes or byte counts for a shared file path within a manifest.
- Updated fflate to 0.8.4 to address [GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98).
- Added package installation, catalog consistency and build checks to CI.
