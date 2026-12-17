# Evidence Package Validation

SODPUB v0.3.0 contains a package validator that checks whether a generated evidence package is complete enough for scientific reuse.

Run:

```bash
npm run demo
node packages/core/dist/validatePackage.js data/demo
```

The validator checks:

- existence and JSON validity of `manifest.json`
- presence of all manifest-listed core artifacts
- non-empty artifact files
- consistency of review counters
- basic before/after quality plausibility

The validator is intentionally conservative. Missing artifacts are errors. Empty artifacts are warnings because some valid reports can theoretically be empty during early prototyping, but this should not happen in publication-ready runs.
