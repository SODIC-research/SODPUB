# Docs Router Runtime Extraction and Route Parity Layer

SODPUB 1.65.0 adds the first actual runtime extraction from the large API bootstrap file.

## Purpose

Version 1.64.0 introduced compiled route descriptor scaffolds. Version 1.65.0 performs the first low-risk runtime extraction by moving docs and CLI route registration into `services/api/src/routes/docsRouter.ts`.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/docs-router-runtime-extraction-record.json` | Runtime extraction record for docs and CLI routes. |
| `api-router/docs-router-response-shape-contract.json` | Response-shape contract for extracted docs router. |
| `api-router/docs-router-smoke-test-plan.json` | Smoke-test plan for extracted docs router. |
| `api-router/docs-router-auth-parity-record.json` | Auth parity record for docs router extraction. |
| `api-router/docs-router-import-reduction-plan.json` | Remaining import cleanup plan after extraction. |
| `api-router/docs-router-extraction-readiness-gate.json` | Readiness gate for the next safe router extraction. |
| `api-router/docs-router-extraction-api-contract.json` | API contract for docs router extraction artifacts. |

## Runtime Change

```text
services/api/src/routes/docsRouter.ts
```

The following routes are now registered through `registerDocsRoutes(app)`:

```text
GET /api/docs/openapi.json
GET /api/docs/postman.json
GET /api/docs/index
GET /api/docs/guides
GET /api/cli/commands
```

## API

```text
GET /api/jobs/:jobId/docs-router-extraction
```

## Important Limitation

The docs router has been extracted, but most other API routes still remain in `services/api/src/index.ts`. The next lowest-risk runtime extraction target is the read-only artifact route group.

## Scientific Role

This layer turns refactoring planning into an actual safe runtime change while preserving route paths, response shapes, and authentication position.
