# Publication Metadata Stewardship and Update Layer

SODPUB 1.32.0 adds a publication metadata stewardship and update layer.

## Purpose

SODPUB already generates DCAT and DCAT-AP.de-oriented metadata. This layer adds a steward-editable publication metadata draft, DCAT field editor schema, completeness scoring, approval state tracking, update API, and change log.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `metadata-stewardship/publication-metadata-draft.json` | Steward-editable publication metadata draft. |
| `metadata-stewardship/metadata-stewardship-plan.json` | Workflow for completing harvestable metadata. |
| `metadata-stewardship/dcat-field-editor-schema.json` | Editable DCAT/DCAT-AP.de-oriented field schema. |
| `metadata-stewardship/metadata-completeness-report.json` | Completeness report for required publication metadata. |
| `metadata-stewardship/metadata-approval-state.json` | Harvesting approval state for publication metadata. |
| `metadata-stewardship/metadata-change-template.json` | Update template for publication metadata edits. |
| `metadata-stewardship/metadata-change-log.json` | Change log for publication metadata edits. |
| `metadata-stewardship/metadata-api-contract.json` | API contract for publication metadata read and update operations. |

## API

```text
GET /api/jobs/:jobId/publication-metadata
POST /api/jobs/:jobId/publication-metadata/update
```

Example update body:

```json
{
  "license": "CC-BY-4.0",
  "publisher": "Example Municipality",
  "keywords": ["open data", "transport"],
  "themes": ["TRAN"],
  "reviewed": true,
  "actor": "steward@example.org",
  "rationale": "Completed required publication metadata."
}
```

## Frontend

The frontend now includes a publication metadata stewardship panel showing metadata completeness, approval state, publisher, license, and missing required fields.

## Scientific Role

This layer strengthens SODPUB because harvestable publication metadata becomes a documented human-in-the-loop artifact instead of a one-off generated file.
