# Security and Deployment Hardening Layer

SODPUB 1.14.0 adds a security and deployment hardening layer.

## Purpose

SODPUB processes untrusted CSV uploads, generates evidence packages, and optionally connects to external systems such as CKAN, object storage, Neo4j, PostgreSQL, and RDF stores. This layer documents security assumptions, threat categories, secret handling, deployment hardening controls, and a release-time security review gate.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `security/threat-model.json` | Threat model for untrusted input, path traversal, connector secrets, publication mistakes, and evidence tampering. |
| `security/api-security-policy.json` | API security policy for production deployments. |
| `security/secrets-configuration-checklist.json` | Secret handling checklist for connector credentials. |
| `security/deployment-hardening-checklist.json` | Deployment hardening checklist. |
| `security/security-review-gate.json` | Security gate before external publication. |

## API

```text
GET /api/jobs/:jobId/security
```

## Scientific Role

The security layer improves SODPUB as a deployable research artifact because security-relevant assumptions and publication gates become explicit evidence rather than undocumented deployment knowledge.
