# Data Dictionary Stewardship and Update Layer

SODPUB 1.31.0 adds a data dictionary stewardship and update layer.

## Purpose

SODPUB already creates a draft data dictionary. This layer makes the dictionary actionable by adding stewardship planning, vocabulary hints, completeness scoring, approval state tracking, change templates, an update API, and a change log.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `dictionary/data-dictionary-stewardship-plan.json` | Steward workflow for verifying and approving dictionary entries. |
| `dictionary/controlled-vocabulary-hint-index.json` | Column-level controlled vocabulary hints. |
| `dictionary/data-dictionary-completeness-report.json` | Completeness metrics for dictionary descriptions and steward review. |
| `dictionary/data-dictionary-approval-state.json` | Publication metadata approval state for the dictionary. |
| `dictionary/data-dictionary-change-template.json` | Update template for dictionary edits. |
| `dictionary/data-dictionary-api-contract.json` | API contract for reading and updating the dictionary. |
| `dictionary/data-dictionary-change-log.json` | Change log for steward dictionary edits. |

## API

```text
GET /api/jobs/:jobId/data-dictionary
POST /api/jobs/:jobId/data-dictionary/update
```

Example update body:

```json
{
  "column": "date",
  "description": "Date of the recorded event.",
  "datatype": "date",
  "required": true,
  "unit": null,
  "controlledVocabulary": "ISO 8601",
  "reviewed": true,
  "actor": "steward@example.org",
  "rationale": "Verified against source system documentation."
}
```

## Frontend

The frontend now includes a data dictionary stewardship panel showing completeness, approval state, and controlled vocabulary hints.

## Scientific Role

This layer strengthens SODPUB because metadata improvement becomes a documented human-in-the-loop workflow rather than a static generated artifact.
