# Research Core Extraction Package Layer

SODPUB 1.133.0 adds a Research Core extraction package.

## Commands

```bash
npm run research -- system:research-core-extraction-package
npm run research -- system:research-core-ready
```

## Runtime File

```text
services/api/src/researchCoreExtractionPackage.ts
```

## Inputs

```text
data/architecture-narrative-package/architecture-narrative-package.json
data/architecture-narrative-package/architecture-narrative-decision.json
data/architecture-narrative-package/architecture-narrative.md
data/architecture-narrative-package/architecture-layer-diagram.mmd
data/architecture-narrative-package/methods-text-blocks.md
data/architecture-narrative-package/operational-support-appendix.md
data/full-system-readiness-report/script-inventory-grouped.csv
data/full-system-readiness-report/minimal-research-pipeline.md
```

## Generated Outputs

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

## Scientific Role

This layer extracts the minimal scientific architecture from the expanded SODPUB system. It foregrounds Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core as the Research Core. Operational lifecycle support is explicitly marked as appendix-scope infrastructure unless a specific paper needs it as reproducibility support.
