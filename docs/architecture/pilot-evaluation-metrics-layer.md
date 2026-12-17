# Pilot Evaluation Metrics Layer

SODPUB 1.94.0 adds an executable pilot evaluation metrics aggregator.

## Commands

```bash
npm run research -- pilot:evaluation-metrics
npm run research -- pilot:evaluation-ready
```

## Runtime File

```text
services/api/src/pilotEvaluationMetrics.ts
```

## Inputs

```text
data/pilot-readiness/pilot-readiness-report.json
data/pilot-deployment/pilot-handover-report.json
data/pilot-rehearsal/pilot-rehearsal-decision-record.json
data/pilot-rehearsal-execution/pilot-rehearsal-execution-readiness.json
data/pilot-dataset-execution/pilot-dataset-execution-report.json
```

## Generated Outputs

```text
data/pilot-evaluation-metrics/pilot-evaluation-metrics.json
data/pilot-evaluation-metrics/pilot-evaluation-summary.json
data/pilot-evaluation-metrics/pilot-evaluation-metrics.csv
```

## Scientific Role

This layer converts the technical pilot preparation chain into evaluation-ready variables. It provides a first machine-readable bridge between the prototype execution artifacts and an empirical pilot study.
