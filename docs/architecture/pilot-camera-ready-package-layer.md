# Pilot Camera-Ready Package Layer

SODPUB 1.103.0 adds an executable pilot camera-ready package generator.

## Commands

```bash
npm run research -- pilot:camera-ready-package
npm run research -- pilot:camera-ready
```

## Runtime File

```text
services/api/src/pilotCameraReadyPackage.ts
```

## Inputs

```text
data/pilot-conference-submission-package/pilot-conference-submission-package.json
data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json
```

## Generated Outputs

```text
data/pilot-camera-ready-package/pilot-camera-ready-package.json
data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json
data/pilot-camera-ready-package/pilot-camera-ready-package.md
data/pilot-camera-ready-package/pilot-camera-ready-checklist.csv
```

## Scientific Role

This layer converts the conference submission scaffold into camera-ready preparation artifacts. It adds a data/software access statement, reproducibility statement, venue manual-work reminders, and a final checklist while preserving prototype limitation and non-certification language.
