# Pilot Dataset Execution Layer

SODPUB 1.93.0 adds an executable pilot dataset execution generator.

## Commands

```bash
npm run research -- pilot:dataset-execution
npm run research -- pilot:dataset-ready
```

## Runtime File

```text
services/api/src/pilotDatasetExecution.ts
```

## Default Input

```text
examples/datasets/accidents-sample.csv
```

## Generated Reports

```text
data/pilot-dataset-execution/pilot-dataset-execution-report.json
data/pilot-dataset-execution/pilot-dataset-evidence-summary.json
data/pilot-dataset-execution/pilot-dataset-execution-decision.json
```

## Execution Scope

The execution layer starts the API, uploads the representative dataset, reads generated suggestions, completes review, reads the evidence manifest, verifies the newest pilot readiness evidence route, downloads the safe manifest artifact, and summarizes produced evidence counts.

## Scientific Role

This layer turns readiness and rehearsal preparation into a concrete representative dataset publishing run. It provides a measurable bridge between the technical pilot harnesses and the observed empirical pilot run.
