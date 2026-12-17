# Research Core Release Capsule Package Layer

SODPUB 1.136.0 adds a shareable release capsule package for the Research Core.

## Commands

```bash
npm run research -- system:research-core-release-capsule-package
npm run research -- system:research-core-release-capsule-ready
```

## Runtime File

```text
services/api/src/researchCoreReleaseCapsulePackage.ts
```

## Inputs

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

## Generated Outputs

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

## Scientific Role

This layer packages reviewer handoff outputs into a compact release capsule. It adds a release README, reviewer index, manifest, source file SHA-256 integrity list, conservative citation note, and sharing checklist. It explicitly keeps DOI, final repository URL, release tag, citation metadata, and impact claims as manual fields until verified.
