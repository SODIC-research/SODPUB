# Interactive Steward Editing Layer

SODPUB 1.45.0 adds an interactive steward editing layer.

## Purpose

The steward workbench introduced a unified view over data dictionary and publication metadata curation. This layer makes that workbench actionable by adding interactive edit plans, default form values, submission contracts, impact previews, inline validation, UI state, and frontend forms.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `stewardship/steward-interactive-edit-plan.json` | Interactive editing plan for dictionary and publication metadata. |
| `stewardship/steward-form-default-values.json` | Frontend-safe default values for steward forms. |
| `stewardship/steward-form-submission-contract.json` | Submission contract for steward form updates. |
| `stewardship/steward-edit-impact-preview.json` | Expected artifact and package effects of steward edits. |
| `stewardship/steward-inline-validation-report.json` | Inline validation report template for steward forms. |
| `stewardship/steward-interactive-ui-state.json` | Default interactive UI state for steward workbench. |
| `stewardship/steward-interactive-api-contract.json` | API contract for interactive steward editing. |

## API

`GET /api/jobs/:jobId/steward-workbench` now includes the interactive artifacts.

The update endpoints remain explicit:

```text
POST /api/jobs/:jobId/data-dictionary/update
POST /api/jobs/:jobId/publication-metadata/update
```

After a successful update, the API refreshes the steward workbench state and marks the package stale.

## Frontend

The frontend now provides editable fields for publication metadata and selected dictionary entries. Actor and rationale are required before submission.

## Scientific Role

This layer improves evaluation realism because participants can perform actual curation actions in the tool interface instead of modifying JSON artifacts manually.
