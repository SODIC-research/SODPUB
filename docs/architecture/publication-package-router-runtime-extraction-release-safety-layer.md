# Publication Package Router Runtime Extraction and Release Safety Layer

SODPUB 1.70.0 adds a publication package router runtime extraction and release safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, and stewardship routes. Version 1.70.0 extracts the release and publication package routes that read or change release-related state.

## Extracted Runtime Module

```text
services/api/src/routes/publicationPackageRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/release-freeze
POST /api/jobs/:jobId/release-freeze/run
GET /api/jobs/:jobId/package-refresh
POST /api/jobs/:jobId/package-refresh/run
GET /api/jobs/:jobId/metadata-materialization
POST /api/jobs/:jobId/metadata-materialization/run
GET /api/jobs/:jobId/deposit
GET /api/jobs/:jobId/public-release
GET /api/jobs/:jobId/release-candidate
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/publication-package-router-runtime-extraction-record.json` | Runtime extraction record for release, deposit, package refresh, and metadata materialization routes. |
| `api-router/publication-package-mutation-safety-contract.json` | Mutation safety contract for release freeze, package refresh, and metadata materialization. |
| `api-router/publication-package-response-shape-contract.json` | Response shape contract for extracted publication package routes. |
| `api-router/publication-package-audit-parity-record.json` | Audit parity record for publication package mutations. |
| `api-router/publication-package-router-smoke-test-plan.json` | Smoke test plan for publication package router extraction. |
| `api-router/publication-package-router-extraction-readiness-gate.json` | Readiness gate for publication package router extraction. |
| `api-router/publication-package-router-extraction-api-contract.json` | API contract for publication package router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/publication-package-router-extraction
```

## Important Mutation Boundary

Release freeze, package refresh, and metadata materialization require `data-steward` or `admin`, require completed jobs, and preserve audit side effects. Metadata materialization marks the package stale, while package refresh regenerates the evidence archive.

## Scientific Role

This layer moves release and publication package behavior into a cohesive router while preserving evidence semantics, auditability, and package freshness claims.
