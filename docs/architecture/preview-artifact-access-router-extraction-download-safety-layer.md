# Preview Artifact Access Router Extraction and Download Safety Layer

SODPUB 1.78.0 adds a preview artifact access router extraction and download safety layer.

## Purpose

Earlier versions extracted evaluation routes. Version 1.78.0 extracts preview and artifact access routes into a cohesive runtime router.

## Extracted Runtime Module

```text
services/api/src/routes/previewArtifactAccessRouter.ts
```

## Extracted Routes

```text
GET /api/jobs/:jobId/preview
GET /api/jobs/:jobId/artifacts/access
GET /api/jobs/:jobId/artifacts/file
GET /api/jobs/:jobId/artifacts/download/:downloadId
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/preview-artifact-access-router-runtime-extraction-record.json` | Runtime extraction record for preview and artifact access routes. |
| `api-router/preview-artifact-access-router-safety-contract.json` | Safety contract for preview metadata and artifact download routes. |
| `api-router/preview-artifact-access-router-response-shape-contract.json` | Response shape contract for extracted preview and artifact access routes. |
| `api-router/preview-artifact-access-router-audit-parity-record.json` | Audit parity record for artifact downloads. |
| `api-router/preview-artifact-access-router-smoke-test-plan.json` | Smoke test plan for preview artifact access router extraction. |
| `api-router/preview-artifact-access-router-extraction-readiness-gate.json` | Readiness gate for preview artifact access router extraction. |
| `api-router/preview-artifact-access-router-extraction-api-contract.json` | API contract for preview artifact access router extraction artifacts. |

## API

```text
GET /api/jobs/:jobId/preview-artifact-access-router-extraction
```

## Important Boundary

Preview and artifact access metadata routes are read-only. Download routes preserve path safety via `resolveSafeArtifactPath` and `resolveDownloadId`, and both preserve the `artifact.downloaded` audit event.

## Scientific Role

This layer separates preview inspection and artifact download access from the remaining API monolith while preserving auditability and path traversal safety.
