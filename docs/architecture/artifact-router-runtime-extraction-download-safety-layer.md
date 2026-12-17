# Artifact Router Runtime Extraction and Download Safety Layer

SODPUB 1.66.0 adds an artifact router runtime extraction and download safety layer.

## Purpose

Version 1.65.0 extracted the low-risk documentation router. Version 1.66.0 extracts the next group: artifact access, evidence validation, HTML report serving, ZIP package download, and wildcard artifact access. This reduces the size of `services/api/src/index.ts` while adding explicit path-safety and audit-parity documentation.

## Extracted Runtime Module

```text
services/api/src/routes/artifactsRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/validation
GET /api/jobs/:jobId/artifacts
GET /api/jobs/:jobId/report
GET /api/jobs/:jobId/download
GET /api/jobs/:jobId/artifact/*
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/artifact-router-runtime-extraction-record.json` | Runtime extraction record for artifact routes. |
| `api-router/artifact-router-path-safety-contract.json` | Path traversal and download safety contract. |
| `api-router/artifact-router-response-shape-contract.json` | Response shape contract for extracted artifact routes. |
| `api-router/artifact-router-audit-parity-record.json` | Audit parity record for package downloads. |
| `api-router/artifact-router-smoke-test-plan.json` | Smoke test plan for artifact router extraction. |
| `api-router/artifact-router-extraction-readiness-gate.json` | Readiness gate for artifact router extraction. |
| `api-router/artifact-router-extraction-api-contract.json` | API contract for artifact router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/artifact-router-extraction
```

## Important Safety Rule

The wildcard artifact endpoint must resolve requested paths against the job directory and reject paths outside that boundary. Package downloads remain restricted to completed jobs with a recorded package path.

## Scientific Role

This layer continues the safe modularization of the API service without changing evidence semantics. It also makes artifact-access security explicit, which is important because artifact download routes are part of reproducibility and public release workflows.
