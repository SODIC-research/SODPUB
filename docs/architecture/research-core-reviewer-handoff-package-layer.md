# Research Core Reviewer Handoff Package Layer

SODPUB 1.135.0 adds a reviewer-facing handoff package for the Research Core.

## Commands

```bash
npm run research -- system:research-core-reviewer-handoff-package
npm run research -- system:research-core-reviewer-handoff-ready
```

## Runtime File

```text
services/api/src/researchCoreReviewerHandoffPackage.ts
```

## Inputs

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

## Generated Outputs

```text
data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-package.json
data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-decision.json
data/research-core-reviewer-handoff-package/reviewer-handoff-readme.md
data/research-core-reviewer-handoff-package/reviewer-reproducibility-protocol.md
data/research-core-reviewer-handoff-package/reviewer-scope-guard.md
data/research-core-reviewer-handoff-package/reviewer-file-index.csv
data/research-core-reviewer-handoff-package/reviewer-command-checklist.csv
data/research-core-reviewer-handoff-package/reviewer-evidence-map.csv
data/research-core-reviewer-handoff-package/reviewer-handoff-checklist.csv
```

## Scientific Role

This layer turns the compact Research Core bundle into a reviewer or dissertation-supervisor handoff. It gives a short entry point, reproducibility protocol, scope guard, command checklist, and evidence map. It explicitly prevents reviewers from interpreting generated lifecycle-support structures as real-world publication, citation, indexing, usage, or impact evidence.
