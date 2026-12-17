# Rule Engine Governance Layer

SODPUB 1.10.0 adds a rule engine governance layer.

## Purpose

SODPUB should not only generate improvement suggestions. It should also explain why rules exist, when they may run automatically, when they require human review, and how new rules can be added safely.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `rules/rule-registry.json` | Static registry of built-in SODPUB rules. |
| `rules/rule-execution-trace.json` | Run-level trace of every rule suggestion. |
| `rules/rule-explainability-report.json` | Per-rule explanation, evidence requirements, and summary statistics. |
| `rules/automation-decision-matrix.json` | Transparent split between automatic-eligible and human-review transformations. |
| `rules/rule-plugin-contract.json` | Extension contract for future rule plugins. |

## API

```text
GET /api/jobs/:jobId/rules
```

## Scientific Role

The rule governance layer improves auditability because rule behavior is no longer hidden in implementation code. The generated artifacts make rule execution transparent, explainable, and suitable for research evaluation.
