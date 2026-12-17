# Privacy Validation Router Runtime Extraction and Validator Safety Layer

SODPUB 1.72.0 adds a privacy validation router runtime extraction and validator safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, stewardship, publication package, and connector routes. Version 1.72.0 extracts privacy, redaction, rule, schema-intelligence, quality, and external validator routes into a cohesive router.

## Extracted Runtime Module

```text
services/api/src/routes/privacyValidationRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/redaction
GET /api/jobs/:jobId/privacy
GET /api/jobs/:jobId/rules
GET /api/jobs/:jobId/schema-intelligence
GET /api/jobs/:jobId/data-quality
GET /api/jobs/:jobId/quality
GET /api/jobs/:jobId/validators
POST /api/jobs/:jobId/validators/run
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/privacy-validation-router-runtime-extraction-record.json` | Runtime extraction record for privacy, redaction, rule, schema, quality, and validator routes. |
| `api-router/privacy-validation-router-safety-contract.json` | Safety contract for read-only inspection routes and external validator execution. |
| `api-router/privacy-validation-router-response-shape-contract.json` | Response shape contract for extracted privacy and validation routes. |
| `api-router/privacy-validation-router-audit-parity-record.json` | Audit parity record for external validator execution. |
| `api-router/privacy-validation-router-smoke-test-plan.json` | Smoke test plan for privacy validation router extraction. |
| `api-router/privacy-validation-router-extraction-readiness-gate.json` | Readiness gate for privacy validation router extraction. |
| `api-router/privacy-validation-router-extraction-api-contract.json` | API contract for privacy validation router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/privacy-validation-router-extraction
```

## Important Safety Boundary

Privacy, redaction, rule, schema, data-quality, and quality routes are read-only. External validator execution defaults to dry-run mode and marks the package stale only when `dryRun=false`.

## Scientific Role

This layer separates safety-critical privacy and validation inspection from the remaining API monolith. It preserves audit events for external validator execution and keeps privacy-gate and validation evidence accessible through a cohesive route boundary.
