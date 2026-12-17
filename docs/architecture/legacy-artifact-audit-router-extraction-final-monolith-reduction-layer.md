# Legacy Artifact Audit Router Extraction and Final Monolith Reduction Layer

SODPUB 1.80.0 adds a legacy artifact audit router extraction and final monolith reduction layer.

## Purpose

Version 1.80.0 extracts the final direct route handlers from `services/api/src/index.ts`.

## Extracted Runtime Module

```text
services/api/src/routes/legacyArtifactAuditRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/artifact
GET /api/jobs/:jobId/audit-events
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/legacy-artifact-audit-router-runtime-extraction-record.json` | Runtime extraction record for legacy artifact and audit event routes. |
| `api-router/legacy-artifact-audit-router-safety-contract.json` | Safety contract for legacy direct artifact serving and audit reads. |
| `api-router/legacy-artifact-audit-router-response-shape-contract.json` | Response shape contract for extracted legacy artifact and audit routes. |
| `api-router/legacy-artifact-audit-router-auth-parity-record.json` | Auth parity record for legacy artifact and audit routes. |
| `api-router/legacy-artifact-audit-router-smoke-test-plan.json` | Smoke test plan for legacy artifact audit router extraction. |
| `api-router/legacy-artifact-audit-router-extraction-readiness-gate.json` | Readiness gate for legacy artifact audit router extraction. |
| `api-router/legacy-artifact-audit-router-extraction-api-contract.json` | API contract for legacy artifact audit router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction
```

## Important Boundary

The legacy artifact route remains path-safe by requiring resolved paths to stay inside the job directory. The audit event route remains read-only.

## Scientific Role

This layer completes the long API monolith reduction work. The API index is now primarily an application bootstrap and router composition entrypoint, while route behavior is delegated to dedicated runtime routers.
