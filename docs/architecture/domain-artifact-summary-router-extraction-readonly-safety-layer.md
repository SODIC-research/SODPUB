# Domain Artifact Summary Router Extraction and Read-Only Safety Layer

SODPUB 1.79.0 adds a domain artifact summary router extraction and read-only safety layer.

## Purpose

Version 1.79.0 extracts the remaining read-only domain artifact summary routes into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/domainArtifactSummaryRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/federation
GET /api/jobs/:jobId/connectors
GET /api/jobs/:jobId/deployment
GET /api/jobs/:jobId/publication
GET /api/jobs/:jobId/compliance
GET /api/jobs/:jobId/security
GET /api/jobs/:jobId/observability
GET /api/jobs/:jobId/release
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/domain-artifact-summary-router-runtime-extraction-record.json` | Runtime extraction record for domain artifact summary routes. |
| `api-router/domain-artifact-summary-router-safety-contract.json` | Read-only safety contract for domain artifact summary routes. |
| `api-router/domain-artifact-summary-router-response-shape-contract.json` | Response shape contract for extracted domain artifact summary routes. |
| `api-router/domain-artifact-summary-router-auth-parity-record.json` | Auth parity record for domain artifact summary routes. |
| `api-router/domain-artifact-summary-router-smoke-test-plan.json` | Smoke test plan for domain artifact summary router extraction. |
| `api-router/domain-artifact-summary-router-extraction-readiness-gate.json` | Readiness gate for domain artifact summary router extraction. |
| `api-router/domain-artifact-summary-router-extraction-api-contract.json` | API contract for domain artifact summary router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/domain-artifact-summary-router-extraction
```

## Important Boundary

The extracted routes are read-only. They must not trigger connector calls, package refreshes, or audit mutations.

## Scientific Role

This layer separates domain-level evidence summaries from the remaining API monolith and narrows the remaining monolithic surface to legacy direct artifact serving and audit event reading.
