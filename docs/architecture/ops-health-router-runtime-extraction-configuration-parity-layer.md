# Ops Health Router Runtime Extraction and Configuration Parity Layer

SODPUB 1.67.0 adds an ops health router runtime extraction and configuration parity layer.

## Purpose

Version 1.65.0 extracted the documentation router and version 1.66.0 extracted artifact routes. Version 1.67.0 extracts health, production readiness, and CI release readiness routes into a dedicated runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/opsHealthRouter.ts
```

## Extracted Routes

```text
GET /health
GET /api/ops/readiness
GET /api/ci/release-readiness
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/ops-router-runtime-extraction-record.json` | Runtime extraction record for health, ops readiness, and CI readiness routes. |
| `api-router/ops-router-response-shape-contract.json` | Response shape contract for extracted ops routes. |
| `api-router/ops-router-auth-boundary-record.json` | Auth boundary record for public health and authenticated `/api` ops routes. |
| `api-router/ops-router-config-dependency-contract.json` | Configuration dependency contract for ops routes. |
| `api-router/ops-router-smoke-test-plan.json` | Smoke test plan for ops router extraction. |
| `api-router/ops-router-extraction-readiness-gate.json` | Readiness gate for ops router extraction. |
| `api-router/ops-router-extraction-api-contract.json` | API contract for ops router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/ops-router-extraction
```

## Important Auth Boundary

`GET /health` stays outside the `/api` authentication middleware boundary. The readiness routes stay behind the existing `/api` middleware because the extracted router is registered after `app.use("/api", requireAuth)`.

## Scientific Role

This layer further reduces the monolithic API surface while preserving operational semantics. It also makes the relationship between deployment configuration, readiness claims, and route-level auth behavior explicit.
