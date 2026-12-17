# Guided Workflow and Frontend Action-Center Layer

SODPUB 1.41.0 adds a guided workflow and frontend action-center layer.

## Purpose

SODPUB now exposes many evidence artifacts and API endpoints. This layer improves operator usability by turning the package state into a guided action center with progress steps, summary cards, next actions, panel registry, user journeys, and UX readiness checks.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `operator-console/guided-workflow-state.json` | User-facing workflow progress state. |
| `operator-console/action-center-summary.json` | Action-center cards and next required actions. |
| `operator-console/job-progress-checklist.json` | End-to-end job progress checklist. |
| `operator-console/frontend-panel-registry.json` | Registry of frontend panels and their API endpoints. |
| `operator-console/user-journey-map.json` | Persona-specific SODPUB user journeys. |
| `operator-console/ux-readiness-gate.json` | UX readiness checks for the selected job. |
| `operator-console/guided-action-api-contract.json` | API contract for guided action-center access. |

## API

```text
GET /api/jobs/:jobId/action-center
```

## Frontend

The frontend now shows a guided action center for completed jobs. It summarizes progress, quality delta, validation issues, package freshness, release freeze state, and next recommended operator actions.

## Scientific Role

This layer supports real tool use in an evaluation setting because participants can follow a guided workflow instead of navigating hundreds of evidence artifacts manually.
