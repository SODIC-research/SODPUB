# Privacy-Aware Release Candidate Routing Layer

SODPUB 1.54.0 adds a privacy-aware release candidate routing layer.

## Purpose

The redaction workflow can create a redacted dataset, but downstream systems need one stable artifact to reference for publication. This layer selects the correct dataset candidate based on the privacy gate and redaction workflow state, then writes a stable `release-candidate/dataset_for_publication.csv`.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `release-candidate/dataset_for_publication.csv` | Selected dataset artifact intended for publication workflows. |
| `release/release-candidate-dataset-selector.json` | Selector explaining whether improved or redacted data were selected. |
| `release/release-candidate-manifest.json` | Manifest for the privacy-aware release candidate. |
| `release/release-artifact-routing-plan.json` | Routing plan for downloads and connectors. |
| `release/release-download-index.json` | Download index for release candidate and review artifacts. |
| `release/connector-dataset-routing-policy.json` | Connector policy for privacy-aware dataset publication. |
| `release/publication-package-readiness-gate.json` | Readiness gate for publication package use. |
| `release/release-candidate-provenance.json` | Provenance for release candidate selection. |
| `release/release-candidate-api-contract.json` | API contract for release candidate artifacts. |

## API

```text
GET /api/jobs/:jobId/release-candidate
```

## Scientific Role

This layer makes the final dataset selection reproducible. The tool no longer leaves open whether connectors should publish the improved data or the redacted data.
