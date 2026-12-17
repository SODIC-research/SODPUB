# API Router Modularization and Route Descriptor Scaffold Layer

SODPUB 1.64.0 adds an API router modularization and route descriptor scaffold layer.

## Purpose

The API service still uses a large `services/api/src/index.ts`. Version 1.63.0 prepared refactoring generally. Version 1.64.0 makes the API router split concrete by adding compiled route descriptor files, route ownership metadata, auth/audit parity expectations, middleware boundaries, and smoke assertions.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/api-router-registry.json` | Domain registry for planned API router modules. |
| `api-router/route-handler-contract.json` | Route handler dependency and behavior contract. |
| `api-router/api-middleware-boundary-plan.json` | Middleware ordering and boundary plan. |
| `api-router/api-router-migration-sequence.json` | Staged sequence for safe router extraction. |
| `api-router/api-route-smoke-assertion-catalog.json` | Smoke assertions for extracted routes. |
| `api-router/api-auth-audit-parity-matrix.json` | Auth and audit parity matrix for route extraction. |
| `api-router/api-router-file-scaffold-index.json` | Compiled route descriptor scaffold index. |
| `api-router/api-route-extraction-status.json` | Current extraction status. |
| `api-router/api-router-modularization-readiness-gate.json` | Readiness gate for router modularization. |
| `api-router/api-router-modularization-api-contract.json` | API contract for router modularization artifacts. |

## API

```text
GET /api/jobs/:jobId/api-router-modularization
```

## Compiled Scaffold Files

```text
services/api/src/routes/types.ts
services/api/src/routes/jobs.ts
services/api/src/routes/artifacts.ts
services/api/src/routes/stewardship.ts
services/api/src/routes/release.ts
services/api/src/routes/connectors.ts
services/api/src/routes/ops.ts
services/api/src/routes/docs.ts
services/api/src/routes/index.ts
```

## Important Limitation

Runtime route extraction is not complete yet. The descriptor files compile and define the target route ownership model, but `services/api/src/index.ts` remains the active runtime entry point until route factories are extracted and smoke-tested.

## Scientific Role

This layer reduces refactoring risk by making API route ownership, auth behavior, audit behavior, and migration order explicit before changing runtime routing.
