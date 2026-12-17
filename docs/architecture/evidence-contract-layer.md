# Evidence Contract Layer

SODPUB 0.9.0 introduces a contract layer for stable scientific and technical reuse.

## Goal

The evidence package should not only contain artifacts. It should also describe how these artifacts can be validated, indexed, reused, and integrated into external Open Data publication workflows.

## Added Artifacts

| Artifact | Purpose |
|---|---|
| `schemas/evidence-manifest.schema.json` | Defines the structure of the evidence package manifest. |
| `schemas/changeset.schema.json` | Defines the structure of accepted transformation records. |
| `schemas/quality-report.schema.json` | Defines the structure of quality reports. |
| `schemas/review-decision.schema.json` | Defines the API contract for human review decisions. |
| `evidence/artifact-index.json` | Lists all artifacts with path, MIME type, purpose, and reproducibility role. |
| `evidence/completeness-matrix.json` | Summarizes package completeness across data, metadata, provenance, validation, and reuse. |
| `governance/operator-action-list.json` | Converts run results into actionable data steward tasks. |
| `connectors/ckan-upload-plan.json` | Specifies a non-destructive CKAN publication sequence. |

## Scientific Role

This layer makes SODPUB outputs easier to inspect, compare, validate, and cite. The JSON Schemas also support long-term stability because downstream users can validate artifacts without relying on the SODPUB implementation.
