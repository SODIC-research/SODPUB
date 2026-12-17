# Operator Console and Workflow UX Layer

SODPUB 1.22.0 adds an operator-facing workflow console layer.

## Purpose

SODPUB now generates many evidence artifacts. The operator console layer makes the result easier to use by consolidating workflow status, publication gates, review items, download bundles, and next actions into UI-oriented artifacts.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `operator-console/workflow-dashboard.json` | Workflow stages and key metrics for the operator UI. |
| `operator-console/gate-decision-summary.json` | Consolidated publication gate summary. |
| `operator-console/review-queue.json` | Rejected and low-confidence items for data stewards and auditors. |
| `operator-console/download-bundle-index.json` | Grouped artifact bundles for operator download workflows. |
| `operator-console/next-action-plan.json` | Prioritized next actions derived from gate results. |

## API

```text
GET /api/jobs/:jobId/operator-console
```

## Scientific Role

This layer improves SODPUB as a real tool because it translates a large evidence package into a guided operator workflow without losing auditability.
