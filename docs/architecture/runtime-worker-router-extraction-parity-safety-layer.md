# Runtime Worker Router Extraction and Parity Safety Layer

SODPUB 1.75.0 adds a runtime worker router extraction and parity safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, stewardship, publication package, connector, privacy validation, job lifecycle, and approval/operator routes. Version 1.75.0 extracts runtime equivalence and worker readiness routes into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/runtimeWorkerRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/runtime-equivalence/harness
POST /api/jobs/:jobId/runtime-equivalence/compare
GET /api/jobs/:jobId/runtime-equivalence
GET /api/jobs/:jobId/worker-dispatcher
GET /api/jobs/:jobId/worker-handlers
GET /api/jobs/:jobId/worker-runtime
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/runtime-worker-router-runtime-extraction-record.json` | Runtime extraction record for runtime equivalence and worker routes. |
| `api-router/runtime-worker-router-mutation-safety-contract.json` | Mutation safety contract for runtime equivalence recomputation. |
| `api-router/runtime-worker-router-response-shape-contract.json` | Response shape contract for extracted runtime equivalence and worker routes. |
| `api-router/runtime-worker-router-audit-parity-record.json` | Audit parity record for runtime equivalence recomputation. |
| `api-router/runtime-worker-router-smoke-test-plan.json` | Smoke test plan for runtime worker router extraction. |
| `api-router/runtime-worker-router-extraction-readiness-gate.json` | Readiness gate for runtime worker router extraction. |
| `api-router/runtime-worker-router-extraction-api-contract.json` | API contract for runtime worker router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/runtime-worker-router-extraction
```

## Important Mutation Boundary

`POST /api/jobs/:jobId/runtime-equivalence/compare` requires `data-steward` or `admin`, requires the job to be completed, recomputes runtime equivalence artifacts, marks the evidence package stale, records an operator action, and records `runtime_equivalence.compared`.

## Scientific Role

This layer separates local-vs-Zeebe runtime parity evidence and worker readiness evidence from the remaining API monolith while preserving auditability and package freshness semantics.
