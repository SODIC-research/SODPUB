# Package Refresh and Mutable Evidence Integrity Layer

SODPUB 1.34.0 adds a package refresh and mutable evidence integrity layer.

## Purpose

Several SODPUB API operations can modify evidence artifacts after a job is completed. Examples include data dictionary edits, publication metadata edits, metadata materialization, signoff updates, and external validator runs. Without a refresh step, checksums and the ZIP archive can become stale.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `package-refresh/package-refresh-policy.json` | Policy for keeping checksums and package archive current after mutable API operations. |
| `package-refresh/package-refresh-status.json` | Current freshness state of the evidence package archive. |
| `package-refresh/package-refresh-api-contract.json` | API contract for package refresh endpoints. |
| `package-refresh/repackaging-plan.json` | Step-by-step plan for regenerating checksums and the zip archive. |
| `package-refresh/post-completion-mutation-registry.json` | Registry of mutable operations that require a package refresh. |
| `package-refresh/package-integrity-validation-state.json` | Validation state after package refresh. |

## API

```text
GET /api/jobs/:jobId/package-refresh
POST /api/jobs/:jobId/package-refresh/run
```

## Mutable Operations

The package is marked stale after:

- `data_dictionary.entry.updated`
- `publication_metadata.updated`
- `metadata.materialized`
- `approval.signoff.recorded`
- `validators.external.executed`

## Scientific Role

This layer is important because SODPUB now supports post-completion curation. The evidence package must remain reproducible and checksum-verifiable even after steward edits and approval actions.
