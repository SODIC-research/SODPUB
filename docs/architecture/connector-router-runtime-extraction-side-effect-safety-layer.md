# Connector Router Runtime Extraction and Side-Effect Safety Layer

SODPUB 1.71.0 adds a connector router runtime extraction and side-effect safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, stewardship, and publication package routes. Version 1.71.0 extracts connector routes that can interact with external systems.

## Extracted Runtime Module

```text
services/api/src/routes/connectorRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/neo4j
POST /api/jobs/:jobId/neo4j/import
POST /api/jobs/:jobId/neo4j/smoke
POST /api/jobs/:jobId/rdf-store/export
POST /api/jobs/:jobId/ckan/publish
POST /api/jobs/:jobId/object-storage/export
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/connector-router-runtime-extraction-record.json` | Runtime extraction record for connector routes. |
| `api-router/connector-router-side-effect-safety-contract.json` | Side-effect safety contract for CKAN, RDF store, Neo4j, and object storage routes. |
| `api-router/connector-router-response-shape-contract.json` | Response shape contract for extracted connector routes. |
| `api-router/connector-router-audit-parity-record.json` | Audit parity record for connector side effects. |
| `api-router/connector-router-smoke-test-plan.json` | Smoke test plan for connector router extraction. |
| `api-router/connector-router-extraction-readiness-gate.json` | Readiness gate for connector router extraction. |
| `api-router/connector-router-extraction-api-contract.json` | API contract for connector router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/connector-router-extraction
```

## Important Safety Boundary

Connector routes are the first extracted router group with real external side-effect potential. CKAN and RDF store routes still default to dry-run mode. All external connector routes fail closed when their target system is not configured.

## Scientific Role

This layer moves external connector behavior into a cohesive router while preserving dry-run defaults, auditability, package-freshness semantics, and configured-failure behavior.
