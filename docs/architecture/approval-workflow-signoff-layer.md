# Approval Workflow and Signoff Layer

SODPUB 1.23.0 adds an approval workflow and signoff layer.

## Purpose

SODPUB now has authentication, role concepts, validation gates, privacy gates, security gates, and operator-console artifacts. This layer connects those pieces into a role-based publication approval workflow.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `approval/role-permission-matrix.json` | Role and permission model for operators, data stewards, privacy reviewers, auditors, and admins. |
| `approval/approval-workflow-state.json` | Current approval state derived from quality, validation, privacy, security, federation, and strict validation gates. |
| `approval/publication-approval-record.json` | Publication approval record with pending signoff placeholders. |
| `approval/exception-request-template.json` | Structured template for documented publication exceptions. |
| `approval/signoff-checklist.json` | Role-based signoff checklist before external publication. |

## API

```text
GET /api/jobs/:jobId/approval
```

## Scientific Role

This layer strengthens SODPUB as an auditable publishing workflow because approvals, exceptions, and role responsibilities become reproducible evidence artifacts instead of informal human decisions.
