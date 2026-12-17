# Operator Action History Tracking Layer

SODPUB 1.43.0 adds an operator action history tracking layer.

## Purpose

The operator command palette introduced endpoint-backed actions. This layer records those actions as evidence so the system can explain which operator-triggered actions were requested, completed, failed, or skipped.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `operator-console/operator-action-history-schema.json` | Schema for immutable operator action history entries. |
| `operator-console/operator-action-outcome-summary.json` | Summary of completed, failed, skipped, and refresh-requiring actions. |
| `operator-console/operator-action-result-index.json` | Action-level result index for the command palette. |
| `operator-console/operator-action-lifecycle-policy.json` | Lifecycle policy for requested, completed, failed, and refresh-required actions. |
| `operator-console/operator-action-replay-plan.json` | Replay plan for operator action histories. |
| `operator-console/operator-action-history-api-contract.json` | API contract for action history access. |
| `operator-console/operator-action-replay-report.json` | Placeholder for future operator action replay results. |

## API Integration

`GET /api/jobs/:jobId/operator-actions` now returns the new history and outcome artifacts.

The following mutating or operator-triggered endpoints append history entries after successful execution:

```text
POST /api/jobs/:jobId/package-refresh/run
POST /api/jobs/:jobId/runtime-equivalence/compare
POST /api/jobs/:jobId/validators/run
POST /api/jobs/:jobId/metadata-materialization/run
POST /api/jobs/:jobId/rdf-store/export
POST /api/jobs/:jobId/ckan/publish
POST /api/jobs/:jobId/neo4j/smoke
POST /api/jobs/:jobId/release-freeze/run
```

## Scientific Role

This layer improves auditability because operator decisions after the initial pipeline run are no longer only implicit in changed artifacts. They become explicit, queryable evidence.
