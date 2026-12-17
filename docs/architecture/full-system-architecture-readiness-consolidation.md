# Full-System Architecture & Readiness Consolidation

SODPUB 1.131.0 adds a top-level architecture consolidation layer.

## Commands

```bash
npm run research -- system:full-readiness-report
npm run research -- system:architecture-consolidation
```

## Runtime File

```text
services/api/src/fullSystemReadinessReport.ts
```

## Generated Outputs

```text
data/full-system-readiness-report/full-system-readiness-report.json
data/full-system-readiness-report/full-system-readiness-decision.json
data/full-system-readiness-report/full-system-readiness-report.md
data/full-system-readiness-report/architecture-layer-map.csv
data/full-system-readiness-report/research-core-vs-operational-support.csv
data/full-system-readiness-report/script-inventory-grouped.csv
data/full-system-readiness-report/artifact-redundancy-candidates.csv
data/full-system-readiness-report/dead-or-support-only-artifacts.csv
data/full-system-readiness-report/minimal-research-pipeline.md
```

## Scientific Role

This layer consolidates the expanded SODPUB architecture into a clearer, paper- and dissertation-ready system view. It separates Research Core from Operational Support, groups scripts, identifies support-only and review-needed artifacts, lists redundancy candidates, and produces a minimal research pipeline that should be used as the main scientific architecture explanation.
