# External Validator Execution and Normalization Layer

SODPUB 1.37.0 adds an external validator execution and normalization layer.

## Purpose

SODPUB already generated strict validation policies and placeholder external validator artifacts. This layer makes the validator workflow more operational by checking command availability, decomposing validator commands, preserving raw outputs, normalizing failed validator results, and exposing validator status through the API.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `validation/external-validator-execution-profile.json` | Execution modes and concrete command decomposition for external validators. |
| `validation/external-validator-command-availability.json` | Validator command availability checks. |
| `validation/external-validator-normalized-issues.json` | Normalized external validator issues. |
| `validation/external-validator-execution-summary.json` | External validator execution summary and production gate. |
| `validation/external-validator-ci-recipe.json` | CI recipe for installing and executing external validators. |
| `validation/external-validator-execution-api-contract.json` | API contract for validator status and execution endpoints. |

## API

```text
GET /api/jobs/:jobId/validators
POST /api/jobs/:jobId/validators/run?dryRun=false
```

## Execution Guard

Real execution still requires:

```text
SODPUB_ENABLE_EXTERNAL_VALIDATORS=true
```

The API checks whether commands such as `pyshacl` are available before running them. Raw outputs are stored in `validation/external-validator-raw/`, while normalized issues are written to `validation/external-validator-normalized-issues.json`.

## Scientific Role

This layer improves SODPUB because strict validation becomes evidence-based instead of only planned. Failed validator executions are preserved, normalized, and connected to package refresh.
