# Research Core Traceability Matrix Package Layer

SODPUB 1.137.0 adds a reviewer-facing traceability matrix package for the Research Core release capsule.

## Commands

```bash
npm run research -- system:research-core-traceability-matrix-package
npm run research -- system:research-core-traceability-ready
```

## Runtime File

```text
services/api/src/researchCoreTraceabilityMatrixPackage.ts
```

## Inputs

```text
data/research-core-release-capsule-package/research-core-release-capsule-package.json
data/research-core-release-capsule-package/research-core-release-capsule-decision.json
data/research-core-release-capsule-package/research-core-release-capsule-readme.md
data/research-core-release-capsule-package/research-core-release-capsule-reviewer-index.md
data/research-core-release-capsule-package/research-core-release-capsule-citation-note.md
data/research-core-release-capsule-package/research-core-release-capsule-manifest.csv
data/research-core-release-capsule-package/research-core-release-capsule-integrity-list.csv
data/research-core-release-capsule-package/research-core-release-capsule-sharing-checklist.csv
```

## Generated Outputs

```text
data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json
data/research-core-traceability-matrix-package/research-core-traceability-matrix-decision.json
data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md
data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv
data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv
data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv
data/research-core-traceability-matrix-package/research-core-traceability-checklist.csv
```

## Scientific Role

This layer maps Research Core claims to evidence files, validation signals, limitations, reproducibility commands, expected decisions, and provenance stages. It makes the release capsule easier to audit without implying real-world publication, citation, indexing, usage, or impact events.
