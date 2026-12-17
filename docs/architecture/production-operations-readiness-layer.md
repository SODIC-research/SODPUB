# Production Operations Readiness Layer

SODPUB 1.47.0 adds a production operations readiness layer.

## Purpose

SODPUB has grown from a local research prototype into a deployment-ready research software stack. This layer documents the operational side: health checks, deployment readiness, smoke testing, observability, backup/restore drills, and incident response.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `ops/production-readiness-checklist.json` | Production readiness checklist for deployment operation. |
| `ops/service-health-contract.json` | Health endpoint contract and expected fields. |
| `ops/docker-compose-service-matrix.json` | Docker Compose service roles, profiles, and ports. |
| `ops/observability-metric-catalog.json` | Operational metrics for production monitoring. |
| `ops/smoke-test-plan.json` | Deployment smoke test plan. |
| `ops/backup-restore-drill-plan.json` | Backup and restore drill plan. |
| `ops/incident-response-runbook.json` | Incident response runbook for operational failures. |
| `ops/deployment-readiness-gate.json` | Required deployment readiness gate. |
| `ops/ops-api-contract.json` | API contract for health and operational readiness endpoints. |

## API

```text
GET /api/ops/readiness
```

The endpoint returns the live deployment readiness gate using current API configuration such as audit, authentication, connector states, and external validator configuration.

## Scientific Role

This layer is relevant for dissertation evaluation because a tool used by participants or external researchers needs documented operational assumptions, smoke tests, and failure handling rather than only source code.
