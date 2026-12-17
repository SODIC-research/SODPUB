# Steward Workbench and Edit-Form Schema Layer

SODPUB 1.44.0 adds a steward workbench and edit-form schema layer.

## Purpose

SODPUB already supports data dictionary and publication metadata updates through separate APIs. This layer unifies those stewardship tasks into a single workbench so data stewards can see readiness, blocking fields, form schemas, validation rules, and current curation state in one place.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `stewardship/steward-workbench-state.json` | Unified state for dictionary and publication metadata stewardship. |
| `stewardship/dictionary-edit-form-schema.json` | Frontend form schema for steward data dictionary edits. |
| `stewardship/publication-metadata-edit-form-schema.json` | Frontend form schema for steward publication metadata edits. |
| `stewardship/steward-edit-validation-rules.json` | Validation rules for steward edits. |
| `stewardship/steward-edit-session-template.json` | Template for a documented steward editing session. |
| `stewardship/steward-workbench-readiness.json` | Readiness checks for opening the steward workbench. |
| `stewardship/steward-workbench-api-contract.json` | API contract for steward workbench and edit endpoints. |
| `stewardship/steward-workbench-audit-template.json` | Audit template for steward workbench events. |

## API

```text
GET /api/jobs/:jobId/steward-workbench
```

The endpoint returns the workbench artifacts plus the current data dictionary and publication metadata artifacts.

## Frontend

The frontend now includes a steward workbench panel showing dictionary completeness, metadata completeness, publisher, license, and blocking curation tasks.

## Scientific Role

This layer improves evaluation usability because participants can curate metadata and dictionary readiness without navigating raw evidence artifacts manually.
