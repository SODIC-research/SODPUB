# Signoff Execution and Final Publication Decision Layer

SODPUB 1.24.0 adds executable signoff handling after the approval workflow layer.

The current API additionally binds approvals to validated metadata bytes and the official profile lock. Changed or unbound approvals require renewal; see the [current workflow contract](metadata-publication-workflow.md) and [2026-09-19 verification](../research/signoff-binding-verification.md). This page retains the original layer overview.

## Purpose

Version 1.23.0 introduced approval workflow artifacts. Version 1.24.0 makes signoff handling operational by adding a mutable signoff ledger, signoff API contract, signoff validation, final publication decision, and API endpoints for recording signoffs.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `approval/signoff-ledger.json` | Mutable role-based signoff ledger. |
| `approval/signoff-api-contract.json` | API contract for reading and recording signoffs. |
| `approval/approval-audit-policy.json` | Audit policy for signoff and final-decision events. |
| `approval/signoff-validation-report.json` | Validation report for missing, blocking, and incomplete signoffs. |
| `approval/final-publication-decision.json` | Final publication decision derived from gates and signoffs. |

## API

```text
GET /api/jobs/:jobId/approval/signoffs
POST /api/jobs/:jobId/approval/signoff
```

Example body:

```json
{
  "role": "data-steward",
  "actor": "steward@example.org",
  "decision": "approved",
  "rationale": "Metadata, validation, privacy, and security gates inspected."
}
```

## Scientific Role

This layer closes the gap between static approval evidence and operational approval execution. Signoffs become auditable, reproducible, and connected to the final publication decision.
