# Privacy and Disclosure-Risk Layer

SODPUB 1.11.0 adds a privacy and disclosure-risk governance layer.

## Purpose

Open Data publication workflows need a conservative pre-check for columns that may indicate personal, sensitive, or re-identification-relevant data. This layer does not provide legal advice. It creates explicit evidence artifacts that require human review when risks are detected.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `privacy/privacy-risk-assessment.json` | Heuristic risk assessment based on column names and uniqueness signals. |
| `privacy/disclosure-risk-register.json` | Structured register of possible disclosure risks. |
| `privacy/data-minimization-checklist.json` | Column-level checklist for publication necessity. |
| `privacy/access-control-policy.json` | Role and publication gate policy for privacy-sensitive runs. |
| `privacy/redaction-suggestion-plan.json` | Suggested review strategies such as redaction, aggregation, generalization, or legal-basis documentation. |

## API

```text
GET /api/jobs/:jobId/privacy
```

## Important Limitation

The privacy layer is a conservative technical pre-check. It must not be treated as a legal assessment and cannot replace review by a responsible data steward or privacy reviewer.

## Scientific Role

The privacy layer improves SODPUB as a publication workflow contribution because it documents privacy-related gates and risk indicators as part of the reproducible evidence package.
