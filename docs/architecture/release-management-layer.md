# Release Management and Versioning Layer

SODPUB 1.12.0 adds a release management and versioning layer.

## Purpose

SODPUB should produce not only improved data and evidence, but also publication-oriented release artifacts. This layer converts a workflow run into a release candidate with version metadata, diff information, publication gates, release notes, and landing-page metadata.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `release/version-manifest.json` | Release candidate metadata with version, quality, and review summary. |
| `release/dataset-version-diff.json` | Before/after version diff for rows, columns, schema changes, and accepted changes. |
| `release/publication-decision-record.json` | Publication gate decision with rationale and gate results. |
| `release/release-notes.md` | Human-readable release notes for the improved dataset. |
| `release/landing-page-metadata.json` | Landing-page metadata for publishing the improved dataset and evidence links. |

## API

```text
GET /api/jobs/:jobId/release
```

## Scientific Role

The release layer makes SODPUB stronger as a publishing workflow because the final output becomes a documented release candidate rather than only a transformed CSV file.
