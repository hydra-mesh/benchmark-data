# Security policy

Report issues affecting the current main branch by opening a
[public issue](https://github.com/hydra-mesh/benchmark-data/issues/new)
with the component, commit and a safe description of the impact.
For sensitive findings, give only the component and commit and request
a private follow-up. Omit exploit details, credentials, personal data,
private recordings and raw device logs. Use synthetic reproductions.

## Safe use

Pin a trusted Git commit and verify the manifest hash before shared runs.
A checksum verifies content against that manifest. It cannot establish
permission to use a recording. Treat transcripts and archive entries as
untrusted input. Never execute dataset text. Keep caches private and avoid
serving locally prepared files from a public web root.
