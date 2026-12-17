# API Bootstrap Composition Cleanup Layer

SODPUB 1.81.0 adds an API bootstrap composition cleanup layer.

## Purpose

Version 1.80.0 removed the final direct route handlers from `services/api/src/index.ts`. Version 1.81.0 goes one step further and moves router composition into a dedicated registration module.

## Extracted Runtime Module

```text
services/api/src/routes/registerApiRoutes.ts
```

## Simplified Bootstrap Module

```text
services/api/src/index.ts
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/api-bootstrap-composition-runtime-extraction-record.json` | Runtime extraction record for API bootstrap composition. |
| `api-router/api-bootstrap-composition-boundary-contract.json` | Boundary contract for the API bootstrap composition root. |
| `api-router/api-bootstrap-composition-order-contract.json` | Explicit route registration order contract. |
| `api-router/api-bootstrap-composition-smoke-test-plan.json` | Smoke test plan for API bootstrap composition. |
| `api-router/api-bootstrap-composition-readiness-gate.json` | Readiness gate for API bootstrap composition. |
| `api-router/api-bootstrap-composition-api-contract.json` | API contract for API bootstrap composition artifacts. |

## API

```text
GET /api/jobs/:jobId/api-bootstrap-composition
```

## Important Boundary

`services/api/src/index.ts` should remain a composition root. It may create the Express app, register middleware, install the auth boundary, initialize the audit logger, delegate route registration, and start the server. It should not contain direct domain route behavior.

## Scientific Role

This layer completes the transition from an API monolith to a router-composed runtime. It makes the system architecture easier to audit because route groups, safety contracts, and registration order are now explicit.
