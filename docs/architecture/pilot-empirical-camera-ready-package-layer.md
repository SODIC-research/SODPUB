# Pilot Empirical Camera-Ready Package Layer

SODPUB 1.125.0 adds an executable empirical camera-ready package generator.

## Commands

```bash
npm run research -- pilot:empirical-camera-ready-package
npm run research -- pilot:empirical-camera-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalCameraReadyPackage.ts
```

## Inputs

```text
data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json
data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json
data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md
data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv
data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv
data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv
```

## Generated Outputs

```text
data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json
data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json
data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md
data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv
```

## Scientific Role

This layer prepares camera-ready revision artifacts from review response materials without inventing reviewer feedback. It generates a response integration plan, camera-ready changelog, DOI/repository checklist, supplement synchronization checklist, and readiness gate. Actual reviewer comments, final manuscript changes, DOI values, and venue-specific upload files remain manual camera-ready inputs.
