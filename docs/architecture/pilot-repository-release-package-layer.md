# Pilot Repository Release Package Layer

SODPUB 1.105.0 adds an executable pilot repository release package generator.

## Commands

```bash
npm run research -- pilot:repository-release-package
npm run research -- pilot:repository-ready
```

## Runtime File

```text
services/api/src/pilotRepositoryReleasePackage.ts
```

## Inputs

```text
data/pilot-release-archive-package/pilot-release-archive-package.json
data/pilot-release-archive-package/pilot-release-archive-package-decision.json
```

## Generated Outputs

```text
data/pilot-repository-release-package/pilot-repository-release-package.json
data/pilot-repository-release-package/pilot-repository-release-package-decision.json
data/pilot-repository-release-package/pilot-repository-release-notes.md
data/pilot-repository-release-package/pilot-repository-release-checklist.csv
```

## Scientific Role

This layer converts archive-ready pilot artifacts into repository-release preparation artifacts. It provides release notes, citation metadata fields, Zenodo metadata fields, repository topics, manual-work items, and a release checklist while preserving the non-certification boundary of the prototype.
