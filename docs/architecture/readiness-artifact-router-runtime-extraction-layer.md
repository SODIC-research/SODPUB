# Readiness Artifact Router Runtime Extraction Layer

SODPUB 1.68.0 adds a readiness artifact router runtime extraction layer.

## Purpose

Earlier versions extracted documentation, artifact download, and ops routes. Version 1.68.0 extracts the large set of read-only readiness artifact routes from `services/api/src/index.ts` into a generic runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/readinessArtifactsRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/frontend-readiness
GET /api/jobs/:jobId/security-hardening
GET /api/jobs/:jobId/supply-chain
GET /api/jobs/:jobId/integration-health
GET /api/jobs/:jobId/zeebe-cutover
GET /api/jobs/:jobId/maintainability
GET /api/jobs/:jobId/refactoring
GET /api/jobs/:jobId/api-router-modularization
GET /api/jobs/:jobId/docs-router-extraction
GET /api/jobs/:jobId/artifact-router-extraction
GET /api/jobs/:jobId/ops-router-extraction
GET /api/jobs/:jobId/readiness-router-extraction
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/readiness-artifact-router-runtime-extraction-record.json` | Runtime extraction record for read-only readiness artifact routes. |
| `api-router/readiness-artifact-router-route-map.json` | Route map for extracted readiness artifact routes. |
| `api-router/readiness-artifact-router-response-shape-contract.json` | Response shape contract for readiness artifact routes. |
| `api-router/readiness-artifact-router-auth-parity-record.json` | Auth parity record for readiness artifact routes. |
| `api-router/readiness-artifact-router-artifact-group-contract.json` | Artifact group contract for readiness routes. |
| `api-router/readiness-artifact-router-smoke-test-plan.json` | Smoke test plan for readiness artifact router extraction. |
| `api-router/readiness-artifact-router-extraction-readiness-gate.json` | Readiness gate for readiness artifact router extraction. |
| `api-router/readiness-artifact-router-extraction-api-contract.json` | API contract for readiness artifact router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/readiness-router-extraction
```

## Important Boundary

The extracted router is read-only. It reads existing evidence artifacts and must not create, update, delete, or recompute them.

## Scientific Role

This layer further reduces the monolithic API while preserving evidence semantics. It also makes the UI, security, supply-chain, integration, orchestration, maintainability, and router-refactoring readiness evidence easier to serve through one consistent read-only route registry.
