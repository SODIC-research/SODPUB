# Approval Operator Router Runtime Extraction and Signoff Safety Layer

SODPUB 1.74.0 adds an approval operator router runtime extraction and signoff safety layer.

## Purpose

Earlier versions extracted documentation, artifact access, ops, readiness, stewardship, publication package, connector, privacy validation, and job lifecycle routes. Version 1.74.0 extracts approval, signoff, operator actions, action center, and operator console routes into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/approvalOperatorRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/approval/signoffs
POST /api/jobs/:jobId/approval/signoff
GET /api/jobs/:jobId/approval
GET /api/jobs/:jobId/operator-actions
GET /api/jobs/:jobId/action-center
GET /api/jobs/:jobId/operator-console
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/approval-operator-router-runtime-extraction-record.json` | Runtime extraction record for approval, signoff, and operator console routes. |
| `api-router/approval-operator-router-mutation-safety-contract.json` | Mutation safety contract for approval signoff recording. |
| `api-router/approval-operator-router-response-shape-contract.json` | Response shape contract for extracted approval and operator console routes. |
| `api-router/approval-operator-router-audit-parity-record.json` | Audit parity record for signoff and final decision events. |
| `api-router/approval-operator-router-smoke-test-plan.json` | Smoke test plan for approval operator router extraction. |
| `api-router/approval-operator-router-extraction-readiness-gate.json` | Readiness gate for approval operator router extraction. |
| `api-router/approval-operator-router-extraction-api-contract.json` | API contract for approval operator router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/approval-operator-router-extraction
```

## Important Mutation Boundary

`POST /api/jobs/:jobId/approval/signoff` requires `data-steward`, `privacy-reviewer`, or `admin`, requires the job to be completed, marks the evidence package stale, and records both signoff and final-decision audit events.

## Scientific Role

This layer separates human approval and operator decision support from the remaining API monolith while preserving auditability, role boundaries, and publication decision semantics.
