# Evaluation Dashboard and Export Layer

SODPUB 1.46.0 adds an evaluation dashboard and export layer.

## Purpose

SODPUB can already aggregate completed jobs into dissertation evaluation records. This layer makes those records easier to reuse by defining dashboard cards, metric definitions, CSV export schema, participant task protocol, a data management plan, an analysis notebook plan, and export endpoints.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `evaluation/evaluation-dashboard-spec.json` | Dashboard specification for dissertation evaluation results. |
| `evaluation/evaluation-metric-catalog.json` | Definitions and interpretations for evaluation metrics. |
| `evaluation/evaluation-csv-export-schema.json` | CSV export schema for evaluation run records. |
| `evaluation/evaluation-participant-task-protocol.json` | Task protocol for empirical evaluation sessions. |
| `evaluation/evaluation-data-management-plan.json` | Data management plan for evaluation artifacts. |
| `evaluation/evaluation-analysis-notebook-plan.json` | Notebook plan for reproducible analysis. |
| `evaluation/evaluation-export-api-contract.json` | API contract for evaluation exports and dashboard access. |

## API

```text
GET /api/evaluation/dashboard
GET /api/evaluation/export/aggregation.json
GET /api/evaluation/export/runs.csv
```

`POST /api/evaluation/aggregate` now also writes `data/evaluation/dissertation-evaluation-runs.csv`.

## Scientific Role

This layer improves dissertation readiness because SODPUB results can now be exported as stable, documented analysis tables instead of being copied manually from JSON artifacts.
