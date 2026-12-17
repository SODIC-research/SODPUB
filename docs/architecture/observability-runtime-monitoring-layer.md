# Observability and Runtime Monitoring Layer

SODPUB 1.13.0 adds an observability and runtime monitoring layer.

## Purpose

SODPUB is intended to become a workflow-oriented publishing tool. Such a tool needs operational observability, not only scientific evidence artifacts. The observability layer documents runtime metrics, health status, service-level objectives, error categories, and dashboard structure.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `observability/runtime-metrics.json` | Run-level execution, quality, validation, and review metrics. |
| `observability/runtime-health-report.json` | Health status for the completed workflow run. |
| `observability/slo-policy.json` | Suggested service-level objectives for deployed SODPUB instances. |
| `observability/error-taxonomy.json` | Structured error taxonomy for operational classification. |
| `observability/monitoring-dashboard-spec.json` | Dashboard widget specification for monitoring deployments. |

## API

```text
GET /api/jobs/:jobId/observability
```

## Scientific Role

This layer supports longitudinal evaluation of SODPUB deployments. It separates empirical runtime observability from publication evidence, while still preserving it in the evidence package.
