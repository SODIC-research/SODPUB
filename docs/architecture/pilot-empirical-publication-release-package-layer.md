# Pilot Empirical Publication Release Package Layer

SODPUB 1.126.0 adds an executable empirical publication release package generator.

## Commands

```bash
npm run research -- pilot:empirical-publication-release-package
npm run research -- pilot:empirical-publication-release-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalPublicationReleasePackage.ts
```

## Inputs

```text
data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json
data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json
data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md
data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv
data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json
data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json
data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md
data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md
data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv
data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv
data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv
data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv
```

## Scientific Role

This layer prepares the post-acceptance and post-publication release phase. It tracks final paper, dataset, software, and repository identifiers, synchronizes citations, drafts release notes, and separates public from restricted artifacts. It deliberately does not assert that a paper is already published; final DOI values, repository URLs, and public artifact visibility remain manual release gates.
