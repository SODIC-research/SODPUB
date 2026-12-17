# SODPUB Evidence Package Guide

The evidence package is the canonical scientific output of a SODPUB run.

Each package contains the original CSV, improved CSV, metadata, provenance, validation reports, graph artifacts, operator actions, stewardship artifacts, API documentation, CI policy, and operational readiness artifacts.

Validate a package with:

```bash
node packages/core/dist/validatePackage.js <path-to-sodpub-output>
```

A valid package has no missing artifacts and all checksums verify.
