# Data Preview and Data Dictionary Layer

SODPUB 1.30.0 adds a data preview and data dictionary layer.

## Purpose

SODPUB operators need a fast way to inspect what changed without downloading the full evidence package. This layer creates bounded row previews, column profiles, transformation previews, a data dictionary draft, and a column-level issue index.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `preview/data-preview-sample.json` | First-row sample preview of original and improved CSV data. |
| `preview/column-profile-index.json` | UI-oriented column profile index with before/after context. |
| `preview/transformation-preview.json` | Bounded preview of accepted transformations. |
| `preview/data-dictionary-draft.json` | Generated data dictionary draft for steward verification. |
| `preview/column-issue-index.json` | Column-level validation and completeness issue index. |
| `preview/preview-api-contract.json` | API contract for dataset preview access. |

## API

```text
GET /api/jobs/:jobId/preview
```

## Frontend

The frontend now displays a data preview panel for completed jobs. It summarizes row and column counts, accepted transformations, and the first column profile entries.

## Privacy Note

Preview artifacts can contain real cell values from the first rows. Treat preview access like dataset access in shared deployments.
