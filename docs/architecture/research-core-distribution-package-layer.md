# Research Core Distribution Package Layer

SODPUB 1.134.0 adds a compact Research Core distribution package.

## Commands

```bash
npm run research -- system:research-core-distribution-package
npm run research -- system:research-core-distribution-ready
```

## Runtime File

```text
services/api/src/researchCoreDistributionPackage.ts
```

## Inputs

```text
data/research-core-extraction-package/research-core-extraction-package.json
data/research-core-extraction-package/research-core-extraction-decision.json
data/research-core-extraction-package/research-core-extraction.md
data/research-core-extraction-package/research-core-script-set.csv
data/research-core-extraction-package/research-core-artifact-set.csv
data/research-core-extraction-package/operational-support-boundary.csv
data/research-core-extraction-package/dissertation-architecture-table.csv
data/research-core-extraction-package/research-core-extraction-checklist.csv
```

## Generated Outputs

```text
data/research-core-distribution-package/research-core-distribution-package.json
data/research-core-distribution-package/research-core-distribution-decision.json
data/research-core-distribution-package/research-core-bundle-readme.md
data/research-core-distribution-package/research-core-operational-support-boundary.md
data/research-core-distribution-package/research-core-distribution-manifest.csv
data/research-core-distribution-package/research-core-architecture-table.csv
data/research-core-distribution-package/research-core-reproducibility-commands.csv
data/research-core-distribution-package/research-core-distribution-checklist.csv
```

## Scientific Role

This layer turns the extracted Research Core into a compact distribution bundle. It gives reviewers, supervisors, and dissertation readers a focused entry point with reproducibility commands, architecture table, manifest, and an explicit boundary separating scientific core material from Operational Support.
