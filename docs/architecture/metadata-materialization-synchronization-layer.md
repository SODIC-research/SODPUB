# Metadata Materialization and Synchronization Layer

SODPUB 1.33.0 adds a metadata materialization and synchronization layer.

## Purpose

SODPUB can now update steward-managed publication metadata. This layer closes the loop by regenerating harvestable `metadata/dcat.ttl` and `metadata/dcat-ap-de.ttl` from the reviewed publication metadata draft.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `metadata-stewardship/metadata-materialization-plan.json` | Plan for regenerating DCAT and DCAT-AP.de-oriented Turtle from steward metadata. |
| `metadata-stewardship/metadata-materialization-readiness.json` | Readiness state before metadata materialization. |
| `metadata-stewardship/metadata-materialization-report.json` | Report of source metadata and generated materialization targets. |
| `metadata-stewardship/metadata-sync-status.json` | Synchronization status between steward metadata and generated RDF metadata. |
| `metadata-stewardship/metadata-materialization-api-contract.json` | API contract for metadata materialization endpoints. |

## API

```text
GET /api/jobs/:jobId/metadata-materialization
POST /api/jobs/:jobId/metadata-materialization/run
```

Materialization requires a completed job and steward-reviewed publication metadata with required fields such as title, description, publisher, license, and distribution URL.

## Frontend

The frontend now includes a metadata materialization panel showing readiness, synchronization status, generated targets, and next action guidance.

## Scientific Role

This layer improves SODPUB because human-curated publication metadata is no longer disconnected from the generated RDF metadata. The synchronization state is explicit and auditable.
