# Evaluation Artifacts

SODPUB 0.8.0 adds a dedicated `evaluation/` folder to make each workflow run usable in later empirical studies.

## Artifacts

| Artifact | Purpose |
|---|---|
| `benchmark-protocol.json` | Defines how the run can be compared against ad-hoc and portal-native publishing baselines. |
| `process-mining-event-log.json` | Provides a normalized event log for analysis in JavaScript, Python, or database pipelines. |
| `process-mining-event-log.xes` | Provides an XES-style export for process mining tools. |
| `rule-coverage-matrix.json` | Summarizes proposed, accepted, and rejected suggestions per rule. |
| `dataset-fingerprint.json` | Captures before/after structural dataset properties. |
| `review-burden-estimate.json` | Gives a transparent heuristic estimate of human review effort. |

## Scientific Role

These files do not claim empirical effectiveness by themselves. They make each SODPUB run observable, comparable, and reusable for later dissertation evaluation.
