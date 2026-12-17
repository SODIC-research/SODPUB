# Evaluation Router Extraction and Aggregation Safety Layer

SODPUB 1.77.0 adds an evaluation router extraction and aggregation safety layer.

## Purpose

Earlier versions extracted the global orchestration overview routes. Version 1.77.0 extracts the dissertation evaluation routes into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/evaluationRouter.ts
```

## Extracted Routes

```text
GET /api/evaluation/measurement-model
GET /api/evaluation/comparative-baseline-protocol
GET /api/evaluation/dissertation
GET /api/evaluation/dashboard
GET /api/evaluation/export/aggregation.json
GET /api/evaluation/export/runs.csv
POST /api/evaluation/aggregate
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/evaluation-router-runtime-extraction-record.json` | Runtime extraction record for evaluation routes. |
| `api-router/evaluation-router-mutation-safety-contract.json` | Mutation safety contract for dissertation evaluation aggregation. |
| `api-router/evaluation-router-response-shape-contract.json` | Response shape contract for extracted evaluation routes. |
| `api-router/evaluation-router-audit-parity-record.json` | Audit parity record for evaluation aggregation. |
| `api-router/evaluation-router-smoke-test-plan.json` | Smoke test plan for evaluation router extraction. |
| `api-router/evaluation-router-extraction-readiness-gate.json` | Readiness gate for evaluation router extraction. |
| `api-router/evaluation-router-extraction-api-contract.json` | API contract for evaluation router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/evaluation-router-extraction
```

## Important Boundary

`POST /api/evaluation/aggregate` requires `data-steward` or `admin`. It may write only evaluation export artifacts and must not mutate job evidence packages.

## Scientific Role

This layer separates the dissertation evaluation surface from the remaining API monolith while preserving aggregation reproducibility, CSV export behavior, and auditability.
