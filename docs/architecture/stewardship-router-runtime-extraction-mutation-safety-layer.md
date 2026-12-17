# Stewardship Router Runtime Extraction and Mutation Safety Layer

SODPUB 1.69.0 adds a stewardship router runtime extraction and mutation safety layer.

## Purpose

Earlier versions extracted documentation, artifact, ops, and read-only readiness routes. Version 1.69.0 extracts the first read/write domain router: stewardship. This moves data dictionary and publication metadata reads and mutations into a dedicated runtime router while preserving authorization, stale-package handling, and audit side effects.

## Extracted Runtime Module

```text
services/api/src/routes/stewardshipRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/steward-workbench
GET /api/jobs/:jobId/data-dictionary
POST /api/jobs/:jobId/data-dictionary/update
GET /api/jobs/:jobId/publication-metadata
POST /api/jobs/:jobId/publication-metadata/update
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/stewardship-router-runtime-extraction-record.json` | Runtime extraction record for stewardship routes. |
| `api-router/stewardship-router-mutation-safety-contract.json` | Mutation safety contract for data dictionary and publication metadata updates. |
| `api-router/stewardship-router-response-shape-contract.json` | Response shape contract for extracted stewardship routes. |
| `api-router/stewardship-router-audit-parity-record.json` | Audit parity record for stewardship access and mutations. |
| `api-router/stewardship-router-smoke-test-plan.json` | Smoke test plan for stewardship router extraction. |
| `api-router/stewardship-router-extraction-readiness-gate.json` | Readiness gate for stewardship router extraction. |
| `api-router/stewardship-router-extraction-api-contract.json` | API contract for stewardship router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/stewardship-router-extraction
```

## Important Mutation Boundary

The mutation routes require the `data-steward` or `admin` role, require the job to be completed, refresh the steward workbench state, mark the package stale, and record an audit event.

## Scientific Role

This layer moves the API from read-only modularization into controlled mutation modularization. That is important because stewardship edits affect metadata, package freshness, auditability, and publication readiness claims.
