# Job Lifecycle Router Runtime Extraction and Review Safety Layer

SODPUB 1.73.0 adds a job lifecycle router runtime extraction and review safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, stewardship, publication package, connector, and privacy validation routes. Version 1.73.0 extracts job creation, job listing, job lookup, suggestions, review completion, and evidence manifest access into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/jobLifecycleRouter.ts
```

## Extracted Routes

```text
POST /api/jobs
GET /api/jobs
GET /api/jobs/:jobId
GET /api/jobs/:jobId/suggestions
POST /api/jobs/:jobId/review
GET /api/jobs/:jobId/manifest
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/job-lifecycle-router-runtime-extraction-record.json` | Runtime extraction record for job creation, listing, suggestions, review, and evidence manifest routes. |
| `api-router/job-lifecycle-router-mutation-safety-contract.json` | Mutation safety contract for job creation and review completion. |
| `api-router/job-lifecycle-router-response-shape-contract.json` | Response shape contract for extracted job lifecycle routes. |
| `api-router/job-lifecycle-router-audit-parity-record.json` | Audit parity record for job creation, review, status changes, and package completion. |
| `api-router/job-lifecycle-router-smoke-test-plan.json` | Smoke test plan for job lifecycle router extraction. |
| `api-router/job-lifecycle-router-extraction-readiness-gate.json` | Readiness gate for job lifecycle router extraction. |
| `api-router/job-lifecycle-router-extraction-api-contract.json` | API contract for job lifecycle router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/job-lifecycle-router-extraction
```

## Important Mutation Boundary

`POST /api/jobs` creates the job, writes the initial manifest, runs the initial pipeline, and optionally auto-completes the job. `POST /api/jobs/:jobId/review` records review decisions, runs the completion pipeline, writes the package, and preserves audit events.

## Scientific Role

This layer extracts the central lifecycle and review path from the API monolith while preserving auditability, status transitions, review semantics, and package completion behavior.
