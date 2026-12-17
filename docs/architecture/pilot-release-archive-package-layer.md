# Pilot Release Archive Package Layer

SODPUB 1.104.0 adds an executable pilot release archive package generator.

## Commands

```bash
npm run research -- pilot:release-archive-package
npm run research -- pilot:archive-ready
```

## Runtime File

```text
services/api/src/pilotReleaseArchivePackage.ts
```

## Inputs

```text
data/pilot-camera-ready-package/pilot-camera-ready-package.json
data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json
```

## Generated Outputs

```text
data/pilot-release-archive-package/pilot-release-archive-package.json
data/pilot-release-archive-package/pilot-release-archive-package-decision.json
data/pilot-release-archive-package/pilot-release-archive-package.md
data/pilot-release-archive-package/pilot-release-archive-manifest.csv
```

## Scientific Role

This layer turns the final camera-ready and evaluation outputs into an archive-oriented manifest with SHA-256 checksums, missing-file disclosure, and release checklist items. It supports reproducible repository releases and artifact review.
