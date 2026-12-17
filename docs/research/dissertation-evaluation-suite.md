# Dissertation Evaluation Suite

SODPUB 1.7.0 adds a dedicated evaluation suite.

## Purpose

The suite prepares SODPUB runs for dissertation-level evaluation. It does not claim empirical effectiveness by itself. It creates consistent measurement artifacts so that multiple runs can later be compared across conditions.

## Run-level Artifacts

| Artifact | Purpose |
|---|---|
| `evaluation/measurement-model.json` | Defines constructs, indicators, and recommended statistics. |
| `evaluation/dataset-suitability-card.json` | Describes whether one dataset run is suitable for empirical comparison. |
| `evaluation/comparative-baseline-protocol.json` | Describes comparison conditions: ad-hoc, portal-native, and SODPUB. |
| `evaluation/dissertation-evaluation-readiness.json` | Checks whether a run is suitable for inclusion in a dissertation evaluation dataset. |

## Batch Evaluation

The batch evaluation CLI processes all CSV files in a directory and writes aggregate outputs.

```bash
npm run batch:evaluate
```

Default input:

```text
examples/datasets
```

Default output:

```text
data/batch-evaluation
```

Generated files:

```text
batch-evaluation-summary.json
batch-evaluation-summary.csv
```

## Scientific Role

This layer makes SODPUB stronger as a dissertation contribution because it connects the implemented software artifact to a measurable evaluation design.
