# Refactoring Execution and Modularization Scaffold Layer

SODPUB 1.63.0 adds a refactoring execution and modularization scaffold layer.

## Purpose

Version 1.62.0 made maintainability risks explicit. Version 1.63.0 turns that diagnosis into an execution scaffold: target API routers, artifact writer modules, dependency direction rules, regression checks, smoke tests, and decision logs.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `refactoring/refactoring-execution-plan.json` | Phased plan for safe router, writer, and frontend panel extraction. |
| `refactoring/api-router-extraction-map.json` | Target API router map for splitting `services/api/src/index.ts`. |
| `refactoring/pipeline-artifact-writer-registry.json` | Target writer registry for splitting `packages/core/src/pipeline.ts`. |
| `refactoring/domain-writer-migration-checklist.json` | Checklist for moving artifact groups into writer modules. |
| `refactoring/dependency-direction-matrix.json` | Allowed and forbidden dependency directions after refactoring. |
| `refactoring/refactoring-regression-suite-plan.json` | Regression suite for preserving evidence semantics. |
| `refactoring/api-route-smoke-test-plan.json` | Smoke-test plan for extracted API routers. |
| `refactoring/refactoring-decision-log-template.json` | Decision-log template for refactoring changes. |
| `refactoring/refactoring-execution-readiness-gate.json` | Readiness gate for beginning contract-preserving refactoring. |
| `refactoring/refactoring-api-contract.json` | API contract for refactoring artifacts. |

## API

```text
GET /api/jobs/:jobId/refactoring
```

## Scaffold Directories

```text
services/api/src/routes/
packages/core/src/pipeline/writers/
apps/frontend/src/panels/
apps/frontend/src/hooks/
```

## Scientific Role

This layer reduces technical debt risk without silently changing research outputs. It specifies how to modularize the codebase while keeping evidence package semantics, artifact paths, checksums, and API contracts stable.
