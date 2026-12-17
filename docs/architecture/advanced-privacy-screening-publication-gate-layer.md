# Advanced Privacy Screening and Publication Gate Layer

SODPUB 1.52.0 adds an advanced privacy screening and publication gate layer.

## Purpose

Open data publication must avoid exposing personal, sensitive, or re-identifiable data. Earlier SODPUB versions included basic privacy risk artifacts. This layer adds pattern-based screening, quasi-identifier scoring, sensitive-column evidence, and a concrete publication privacy gate.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `privacy/personal-data-pattern-report.json` | Column-name and sample-value personal-data pattern screening. |
| `privacy/quasi-identifier-risk-score.json` | Uniqueness-based quasi-identifier risk scoring. |
| `privacy/sensitive-column-evidence.json` | Sensitive-column evidence derived from column names. |
| `privacy/publication-privacy-gate.json` | Publication gate derived from personal-data and quasi-identifier screening. |
| `privacy/privacy-review-workflow.json` | Privacy review states and required decision fields. |
| `privacy/redaction-decision-template.json` | Redaction or publication decision template for risky columns. |
| `privacy/data-protection-impact-note.json` | Technical data-protection impact note. |
| `privacy/privacy-audit-api-contract.json` | API contract for privacy screening artifacts. |

## API

```text
GET /api/jobs/:jobId/privacy
```

## Important Limitation

The screening is technical and heuristic. It is not legal advice and cannot replace a real privacy or data-protection review.

## Scientific Role

This layer improves SODPUB as a dissertation contribution because it makes privacy gating explicit, evidence-based, and reproducible instead of leaving privacy review as an undocumented manual step.
