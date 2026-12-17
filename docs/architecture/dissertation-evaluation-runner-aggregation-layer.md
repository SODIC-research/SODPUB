# Dissertation Evaluation Runner and Aggregation Layer

SODPUB 1.40.0 adds a dissertation evaluation runner and aggregation layer.

## Purpose

SODPUB now has strong evidence packaging, validation, runtime equivalence, Neo4j import, and release-freeze support. This layer prepares the empirical dissertation evaluation by defining a study protocol, standardized run records, condition comparison templates, aggregation rules, descriptive statistics, and validity threats.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `evaluation/dissertation-study-protocol.json` | Dissertation-level study protocol for comparing SODPUB with baselines. |
| `evaluation/evaluation-run-record-schema.json` | Schema for extracting standardized evaluation run records. |
| `evaluation/condition-comparison-template.json` | Comparison template for ad-hoc, portal-native, and SODPUB conditions. |
| `evaluation/batch-evaluation-aggregation-plan.json` | Aggregation plan for multi-run evaluation results. |
| `evaluation/descriptive-statistics-template.json` | Descriptive statistics template for dissertation reporting. |
| `evaluation/validity-threat-register.json` | Threats to validity and mitigations for empirical evaluation. |
| `evaluation/dissertation-evaluation-api-contract.json` | API contract for dissertation evaluation aggregation endpoints. |

## API

```text
GET /api/evaluation/dissertation
POST /api/evaluation/aggregate
```

The aggregation endpoint reads completed SODPUB jobs and generates standardized run records with quality deltas, metadata deltas, accepted changes, validation violations, artifact counts, verified checksums, and estimated time to publication.

## Scientific Role

This layer moves SODPUB closer to dissertation use because it turns individual tool runs into structured empirical evaluation records.
