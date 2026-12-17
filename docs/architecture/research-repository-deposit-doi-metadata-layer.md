# Research Repository Deposit and DOI Metadata Layer

SODPUB 1.56.0 adds a research repository deposit and DOI metadata layer.

## Purpose

The public release bundle is suitable for reuse, but scientific publication usually also needs repository metadata, availability statements, DOI readiness, and a clear inventory of deposit artifacts. This layer prepares those artifacts without pretending to mint a DOI offline.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `deposit/research-repository-deposit-plan.json` | Repository deposit plan for DOI-backed publication. |
| `deposit/zenodo-metadata.json` | Zenodo metadata draft. |
| `deposit/codemeta.json` | CodeMeta software metadata draft. |
| `deposit/github-release-draft.md` | GitHub release-note draft. |
| `deposit/software-availability-statement.md` | Software availability statement. |
| `deposit/data-availability-statement.md` | Data availability statement. |
| `deposit/open-science-compliance-checklist.json` | Open-science deposit checklist. |
| `deposit/release-artifact-inventory.json` | Inventory of artifacts intended for deposit. |
| `deposit/deposit-readiness-gate.json` | Readiness gate for repository deposit. |
| `deposit/deposit-api-contract.json` | API contract for deposit artifacts. |

## API

```text
GET /api/jobs/:jobId/deposit
```

## Important Limitation

SODPUB prepares metadata and checks for DOI publication. DOI minting still has to happen in an external repository such as Zenodo or an institutional repository.

## Scientific Role

This layer makes SODPUB stronger as a dissertation contribution because the path from generated evidence package to citable research artifact is now explicit and reproducible.
