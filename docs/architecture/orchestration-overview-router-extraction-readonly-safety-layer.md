# Orchestration Overview Router Extraction and Read-Only Safety Layer

SODPUB 1.76.0 adds an orchestration overview router extraction and read-only safety layer.

## Purpose

Earlier versions extracted job-specific runtime and worker routes. Version 1.76.0 extracts the global orchestration overview routes that expose Camunda task contracts, worker bindings, deployment plans, and BPMN linting.

## Extracted Runtime Module

```text
services/api/src/routes/orchestrationOverviewRouter.ts
```

## Extracted Routes

```text
GET /api/orchestration/contract
GET /api/orchestration/worker-bindings
GET /api/orchestration/deployment-plan
GET /api/orchestration/bpmn-lint
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/orchestration-overview-router-runtime-extraction-record.json` | Runtime extraction record for global orchestration overview routes. |
| `api-router/orchestration-overview-router-safety-contract.json` | Read-only safety contract for orchestration overview routes. |
| `api-router/orchestration-overview-router-response-shape-contract.json` | Response shape contract for extracted orchestration overview routes. |
| `api-router/orchestration-overview-router-auth-parity-record.json` | Auth parity record for orchestration overview routes. |
| `api-router/orchestration-overview-router-smoke-test-plan.json` | Smoke test plan for orchestration overview router extraction. |
| `api-router/orchestration-overview-router-extraction-readiness-gate.json` | Readiness gate for orchestration overview router extraction. |
| `api-router/orchestration-overview-router-extraction-api-contract.json` | API contract for orchestration overview router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/orchestration-overview-router-extraction
```

## Important Boundary

The extracted routes are read-only and derived from static orchestration metadata. They do not mutate job artifacts, runtime state, or connector state.

## Scientific Role

This layer separates global BPMN/Camunda orchestration metadata from the remaining API monolith and makes the runtime contract easier to inspect independently from job-specific evidence packages.
