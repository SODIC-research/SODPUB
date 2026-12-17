# Publication and Open-Science Archiving Layer

SODPUB 1.16.0 adds a publication and open-science archiving layer.

## Purpose

SODPUB should support scientific reuse beyond local execution. This layer prepares evidence packages for replication, citation, GitHub release publication, and DOI-oriented archival deposition.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `publication/replication-package-manifest.json` | Minimum artifact set and reproduction steps for replication packages. |
| `publication/zenodo-metadata-draft.json` | Draft metadata for DOI-oriented archival deposition. |
| `publication/github-release-plan.json` | GitHub release plan for evidence package publication. |
| `publication/artifact-citation-bundle.json` | Citation targets and manuscript-use guidance. |
| `publication/open-science-readiness.json` | Open-science readiness gate for archiving and reuse. |

## API

```text
GET /api/jobs/:jobId/publication
```

## Scientific Role

This layer strengthens SODPUB as a dissertation contribution because it turns each workflow run into a replication-ready, citation-aware, archivable research artifact.
