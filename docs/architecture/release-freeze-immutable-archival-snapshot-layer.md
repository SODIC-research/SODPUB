# Release Freeze and Immutable Archival Snapshot Layer

SODPUB 1.35.0 adds a release freeze and immutable archival snapshot layer.

## Purpose

SODPUB supports post-completion curation, including metadata edits, dictionary updates, signoffs, validator runs, and package refreshes. This layer defines when a curated evidence package can be frozen for archival publication.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `release-freeze/release-freeze-policy.json` | Policy for creating immutable archival release snapshots. |
| `release-freeze/release-freeze-readiness.json` | Readiness checks before freezing a release. |
| `release-freeze/immutable-release-snapshot.json` | Planned or frozen immutable release snapshot. |
| `release-freeze/release-freeze-checklist.json` | Checklist for release freezing. |
| `release-freeze/archive-publication-gate.json` | Publication gate for archival release readiness. |
| `release-freeze/release-freeze-api-contract.json` | API contract for release freeze endpoints. |

## API

```text
GET /api/jobs/:jobId/release-freeze
POST /api/jobs/:jobId/release-freeze/run
```

## Freeze Gate

A release can be frozen only when:

- package refresh status is not stale
- package integrity validation passed
- final publication decision is positive
- metadata is synchronized
- publication metadata is approved for harvesting
- data dictionary is approved for publication metadata

## Scientific Role

This layer supports dissertation-grade reproducibility because the final release state is explicitly frozen and separated from later mutable curation actions.
