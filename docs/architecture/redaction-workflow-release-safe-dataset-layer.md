# Redaction Workflow and Release-Safe Dataset Layer

SODPUB 1.53.0 adds a redaction workflow and release-safe dataset layer.

## Purpose

The privacy publication gate can block or warn before publication. This layer makes the next technical step explicit by deriving a redaction execution plan, generating a redacted CSV, producing a preview, summarizing the impact, and documenting the release-safe column set.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `redacted/dataset_redacted.csv` | Technically redacted CSV derived from the improved dataset. |
| `redaction/redaction-rule-catalog.json` | Redaction strategy catalog. |
| `redaction/redaction-execution-plan.json` | Executable redaction plan derived from the privacy gate. |
| `redaction/redacted-dataset-preview.json` | Preview of redacted records without requiring raw artifact inspection. |
| `redaction/redaction-impact-summary.json` | Affected-column and affected-cell summary. |
| `redaction/release-safe-column-set.json` | Column-level release mode index. |
| `redaction/anonymization-policy.json` | Technical anonymization and redaction policy. |
| `redaction/redaction-workflow-state.json` | Workflow state for redaction review. |
| `redaction/redaction-api-contract.json` | API contract for redaction artifacts. |

## API

```text
GET /api/jobs/:jobId/redaction
```

## Important Limitation

The redacted dataset is a technical safeguard and review artifact. It does not certify legal anonymization and must be reviewed before publication when the privacy gate is blocked.

## Scientific Role

This layer improves reproducibility because redaction is no longer an undocumented external step. The plan, output, preview, and limitations are part of the evidence package.
