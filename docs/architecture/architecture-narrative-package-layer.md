# Architecture Narrative Package Layer

SODPUB 1.132.0 adds a paper- and dissertation-facing architecture narrative package.

## Commands

```bash
npm run research -- system:architecture-narrative-package
npm run research -- system:architecture-narrative-ready
```

## Runtime File

```text
services/api/src/architectureNarrativePackage.ts
```

## Inputs

```text
data/full-system-readiness-report/full-system-readiness-report.json
data/full-system-readiness-report/full-system-readiness-decision.json
data/full-system-readiness-report/full-system-readiness-report.md
data/full-system-readiness-report/architecture-layer-map.csv
data/full-system-readiness-report/research-core-vs-operational-support.csv
data/full-system-readiness-report/script-inventory-grouped.csv
data/full-system-readiness-report/minimal-research-pipeline.md
```

## Generated Outputs

```text
data/architecture-narrative-package/architecture-narrative-package.json
data/architecture-narrative-package/architecture-narrative-decision.json
data/architecture-narrative-package/architecture-narrative.md
data/architecture-narrative-package/architecture-layer-diagram.mmd
data/architecture-narrative-package/methods-text-blocks.md
data/architecture-narrative-package/operational-support-appendix.md
data/architecture-narrative-package/architecture-narrative-sections.csv
data/architecture-narrative-package/architecture-figure-captions.csv
data/architecture-narrative-package/reviewer-explanation-blocks.csv
data/architecture-narrative-package/architecture-narrative-checklist.csv
```

## Scientific Role

This layer turns the consolidated architecture into usable scientific writing material. It provides a clear Research Core vs Operational Support narrative, Mermaid layer diagram, methods text blocks, appendix text, figure captions, and reviewer explanation blocks. It is intended to help present the large SODPUB system without overstating operational support as the scientific core.
