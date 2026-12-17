# Production Security Hardening Layer

SODPUB 1.58.0 adds a production security hardening layer.

## Purpose

SODPUB already contains security policies and supply-chain evidence. This layer makes production access control, endpoint authorization, headers, rate limits, secret scanning, authentication modes, and audit coverage explicit.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `security/role-permission-matrix.json` | Production role and permission matrix. |
| `security/endpoint-authorization-matrix.json` | Endpoint-level authorization matrix. |
| `security/security-headers-policy.json` | Recommended security header policy. |
| `security/rate-limit-policy.json` | Production rate-limit policy. |
| `security/secret-exposure-scan-plan.json` | Secret exposure scan plan. |
| `security/production-auth-configuration-guide.json` | Supported authentication deployment modes. |
| `security/audit-trail-completeness-policy.json` | Required audit event coverage for state-changing endpoints. |
| `security/security-hardening-readiness-gate.json` | Production security hardening readiness gate. |
| `security/security-hardening-api-contract.json` | API contract for security hardening artifacts. |

## API

```text
GET /api/jobs/:jobId/security-hardening
```

## Scientific Role

This layer directly addresses the gap between a research prototype and a controlled pilot deployment. It documents which roles may perform risky actions and which operational security conditions block a production-readiness claim.
