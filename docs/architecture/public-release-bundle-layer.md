# Public Release Bundle Layer

SODPUB 1.55.0 adds a public release bundle layer.

## Purpose

The release candidate layer selects one stable dataset artifact for publication. This layer packages that dataset with metadata, a README, a license note, reuse guidance, citation guidance, and a ZIP archive so that external users and portals have a compact public release bundle.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `public-release/dataset.csv` | Stable dataset file for public reuse. |
| `public-release/dcat.ttl` | DCAT metadata copied into the public release bundle. |
| `public-release/dcat-ap-de.ttl` | DCAT-AP.de metadata copied into the public release bundle. |
| `public-release/datapackage.json` | Tabular data package copied into the public release bundle. |
| `public-release/README.md` | Public release README. |
| `public-release/LICENSE.txt` | Public release license note. |
| `release/public-release.zip` | Zipped public release bundle. |
| `release/public-release-bundle-manifest.json` | Manifest for public release bundle files. |
| `release/public-release-file-index.json` | File index for public release contents. |
| `release/public-release-license-note.json` | License and publisher note for public reuse. |
| `release/public-release-reuse-guide.json` | Reuse guidance for public bundle consumers. |
| `release/public-release-citation-note.json` | Citation note for public release consumers. |
| `release/public-release-readiness-gate.json` | Readiness gate for public release publication. |
| `release/public-release-api-contract.json` | API contract for public release artifacts. |

## API

```text
GET /api/jobs/:jobId/public-release
```

## Scientific Role

This layer makes the final output of SODPUB more reusable because it separates the compact public bundle from the full, audit-heavy evidence package.
