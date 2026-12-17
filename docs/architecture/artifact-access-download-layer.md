# Artifact Access and Download Layer

SODPUB 1.29.0 adds an artifact access and download layer.

## Purpose

SODPUB evidence packages now contain more than 200 artifacts. This layer makes those artifacts accessible through a policy, download index, safe path rules, bundle catalog, citation index, and API endpoints.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `artifact-access/artifact-access-policy.json` | Artifact visibility and access-control policy. |
| `artifact-access/artifact-download-index.json` | Operator-facing artifact download index. |
| `artifact-access/safe-artifact-path-policy.json` | Safe path resolution policy for file downloads. |
| `artifact-access/artifact-bundle-catalog.json` | Grouped artifact bundle catalog. |
| `artifact-access/artifact-citation-index.json` | Citation-oriented artifact index. |
| `artifact-access/artifact-access-api-contract.json` | API contract for artifact access and downloads. |

## API

```text
GET /api/jobs/:jobId/artifacts/access
GET /api/jobs/:jobId/artifacts/file?path=improved/dataset_improved.csv
GET /api/jobs/:jobId/artifacts/download/improved-csv
```

## Safety

Downloads are resolved through safe relative paths. Absolute paths and traversal paths are rejected. The full package archive is exposed only through the explicit controlled reference in the download index.

## Scientific Role

This layer improves SODPUB as reusable research software because evidence artifacts can be accessed individually without manually unpacking or inspecting the full package.
