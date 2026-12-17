# Operator Action Command Palette Layer

SODPUB 1.42.0 adds an operator action command palette layer.

## Purpose

SODPUB now has many specialized endpoints for refresh, validation, metadata materialization, runtime equivalence, graph import, and release freeze. This layer exposes safe endpoint-backed quick actions to the frontend without hiding their semantics behind a generic action endpoint.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `operator-console/operator-action-execution-policy.json` | Policy for explicit operator-triggered actions. |
| `operator-console/quick-action-registry.json` | Endpoint-backed quick actions for the selected job. |
| `operator-console/operator-action-safety-matrix.json` | Safety profile for available operator actions. |
| `operator-console/operator-command-palette.json` | Grouped command-palette actions for the frontend. |
| `operator-console/operator-action-history.json` | Mutable action history placeholder. |
| `operator-console/operator-action-audit-template.json` | Audit event template for operator actions. |
| `operator-console/operator-action-api-contract.json` | API contract for operator action registry access. |

## API

```text
GET /api/jobs/:jobId/operator-actions
```

## Frontend

The frontend now includes an operator command palette that shows recommended and enabled actions. Each quick action points to the existing specialized endpoint such as package refresh, runtime equivalence comparison, validator dry-run, metadata materialization, RDF store dry-run, CKAN dry-run, Neo4j smoke test, or release freeze.

## Scientific Role

This layer improves usability for evaluation participants because the system now guides users from evidence inspection to explicit next actions.
