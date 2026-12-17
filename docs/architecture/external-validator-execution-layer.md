# External Validator Execution Layer

SODPUB 1.21.0 adds an external validator execution layer.

## Purpose

Version 1.20.0 defined strict validator contracts. Version 1.21.0 adds concrete run-plan artifacts and an API endpoint that can dry-run or execute environment-specific validator commands.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `validation/external-validator-run-plan.json` | Validator commands, inputs, raw output targets, and execution guards. |
| `validation/external-validator-readiness.json` | Readiness gate before executing validators. |
| `validation/external-validator-results.json` | Normalized result file. Created as a placeholder during deterministic generation and overwritten by the runner. |
| `validation/external-validator-normalization-map.json` | Mapping from validator-specific output shapes to SODPUB issue shape. |
| `validation/external-validator-adapter-status.json` | Declares which validators are bundled, external, or profile-specific. |
| `validation/external-validator-raw/README.md` | Explains where raw validator outputs are preserved. |

## API

```text
POST /api/jobs/:jobId/validators/run?dryRun=true
POST /api/jobs/:jobId/validators/run?dryRun=false
```

Real execution requires:

```text
SODPUB_ENABLE_EXTERNAL_VALIDATORS=true
```

## Safety

The default mode is dry-run. This prevents local demos and tests from failing when pySHACL, Jena, CSVW, or DCAT-AP.de validators are not installed.

## Scientific Role

This layer closes the gap between internal lightweight validation and strict external validation by making validator execution explicit, auditable, and reproducible.
