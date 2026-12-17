# Data Quality Layer

SODPUB 1.8.0 adds a dedicated data-quality layer.

## Purpose

The previous versions already calculated overall quality scores. The new layer makes quality problems operationally actionable by generating issue registers, column-level matrices, remediation plans, and rule severity summaries.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `data-quality/issue-register.json` | Structured list of detected technical, completeness, consistency, validation, and governance issues. |
| `data-quality/column-quality-matrix.json` | Per-column completeness, uniqueness, type-strength, header-normalization, and combined scores. |
| `data-quality/remediation-plan.json` | Prioritized actions derived from the issue register. |
| `data-quality/rule-severity-profile.json` | Rule-level confidence, acceptance, rejection, and severity profile. |

## API

```text
GET /api/jobs/:jobId/data-quality
```

## Scientific Role

The data-quality layer strengthens SODPUB as a dissertation artifact because it connects the black-box notion of "improvement" to inspectable and repeatable evidence.
