# Research Core Architecture Freeze Package Layer

SODPUB 1.140.0 adds a Research Core architecture freeze and cleanup package.

## Commands

```bash
npm run research -- system:research-core-architecture-freeze-package
npm run research -- system:research-core-architecture-freeze-ready
```

## Runtime File

```text
services/api/src/researchCoreArchitectureFreezePackage.ts
```

## Inputs

```text
data/research-core-final-review-package/research-core-final-review-package.json
data/research-core-final-review-package/research-core-final-review-decision.json
data/research-core-final-review-package/research-core-final-review-report.md
data/research-core-final-review-package/research-core-release-readiness-summary.md
data/research-core-final-review-package/research-core-final-review-items.csv
data/research-core-final-review-package/research-core-gap-resolution-plan.csv
data/research-core-final-review-package/research-core-final-signoff-checklist.csv
data/full-system-readiness-report/full-system-readiness-report.json
data/full-system-readiness-report/architecture-layer-map.csv
data/full-system-readiness-report/script-inventory-grouped.csv
data/full-system-readiness-report/artifact-redundancy-candidates.csv
data/full-system-readiness-report/dead-or-support-only-artifacts.csv
data/full-system-readiness-report/minimal-research-pipeline.md
```

## Generated Outputs

```text
data/research-core-architecture-freeze-package/research-core-architecture-freeze-package.json
data/research-core-architecture-freeze-package/research-core-architecture-freeze-decision.json
data/research-core-architecture-freeze-package/research-core-architecture-freeze.md
data/research-core-architecture-freeze-package/REVIEWER_START_HERE.md
data/research-core-architecture-freeze-package/research-core-release-readiness-freeze-summary.md
data/research-core-architecture-freeze-package/research-core-freeze-decisions.csv
data/research-core-architecture-freeze-package/research-core-frozen-pipeline.csv
data/research-core-architecture-freeze-package/research-core-cleanup-plan.csv
data/research-core-architecture-freeze-package/research-core-paper-scope-guard.csv
data/research-core-architecture-freeze-package/research-core-empirical-next-steps.csv
data/research-core-architecture-freeze-package/research-core-architecture-freeze-checklist.csv
```

## Scientific Role

This layer stops the architecture-expansion phase. It freezes the Research Core as the scientific main system, moves Operational Support into appendix scope, adds a cleanup plan for redundancy candidates, creates a reviewer start file, and documents the real empirical next steps required before making empirical claims.
