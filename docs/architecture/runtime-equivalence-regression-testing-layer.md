# Runtime Equivalence and Regression Testing Layer

SODPUB 1.28.0 adds a runtime equivalence and regression testing layer.

## Purpose

SODPUB is moving toward multiple execution modes: local API execution, worker dispatch simulation, and future Zeebe-backed runtime execution. This layer defines how those modes are compared and how releases are regression-tested.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `testing/runtime-equivalence-test-suite.json` | Local API, worker dispatch, and future Zeebe runtime equivalence tests. |
| `testing/runtime-equivalence-comparison-template.json` | Template for documenting local API versus Zeebe runtime comparisons. |
| `testing/deterministic-fixture-index.json` | Deterministic fixture catalog for CI and regression tests. |
| `testing/regression-test-matrix.json` | Regression test matrix by functional area. |
| `testing/ci-quality-gate.json` | CI-oriented quality gate derived from validation and quality evidence. |
| `testing/release-regression-checklist.json` | Release checklist with build, test, and validation commands. |

## API

```text
GET /api/jobs/:jobId/runtime-equivalence
```

## Scientific Role

This layer makes SODPUB stronger as research software because it defines how claims of runtime equivalence and release quality must be evidenced.
