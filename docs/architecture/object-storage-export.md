# Object Storage Export

SODPUB 1.4.0 adds optional S3-compatible object storage export.

## Purpose

The local evidence package remains the canonical scientific output. Object storage is an operational mirror for deployments that need durable artifact access, for example through MinIO or S3-compatible storage.

## Configuration

```text
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=sodpub-evidence
S3_ACCESS_KEY_ID=sodpub
S3_SECRET_ACCESS_KEY=sodpub-secret
S3_FORCE_PATH_STYLE=true
```

## API

```text
POST /api/jobs/:jobId/object-storage/export
```

The endpoint requires a completed job and data-steward access when authentication is enabled. It preflights regular files in the job evidence directory and rejects symlinks/junctions or special files before contacting storage.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `object-storage/export-plan.json` | Describes how evidence artifacts map to object keys. |
| `object-storage/retention-policy.json` | Describes retention and immutability expectations. |
| `object-storage/object-index.json` | Lists local paths and corresponding object keys. |
| `object-storage/backup-restore-plan.json` | Describes how to restore a scientific evidence package after operational failure. |

## Scientific Role

Object storage is not the source of truth. The ZIP evidence package plus checksums remain the canonical reproducibility artifact.

## Runtime export attempts (after 1.144.2)

`S3_PREFIX` is now a base prefix (default `sodpub`), not the final dataset destination. Keys are `<base>/<jobId>/<attemptId>/<relativePath>`. Every explicit request gets a new UUID namespace, so different jobs and repeated exports do not replace earlier objects. Existing exports are not moved or deleted. Consumers that relied on old flat keys must use the returned `prefix`. Generated planning/index artifacts are descriptive; the runtime receipt is authoritative for the actual destination.

Local `connectors/object-storage-publications/<attemptId>/result.json` records `sending`, `completed` or `uncertain`, the intended object count, confirmed paths/count, pending path, bucket and prefix. Each update replaces the receipt atomically. The new receipt itself is not among the files selected for that attempt. The mutable local coordination file `package-refresh/package-refresh-status.json` is excluded. Prior receipts may be included. Adding evidence marks the local ZIP stale. Refresh it explicitly when needed.

A successful API response (200) confirms completion of the selected uploads; transport/storage errors return 502 with `uncertain` and retained progress. The pending object may already exist remotely. There is no rollback, remote deletion or automatic retry; retrying creates a new namespace. Interrupted processes may leave `sending`, which does not prove an active request. Raw SDK errors and credentials are not returned or retained in receipts. Each PUT has a 60-second timeout.

Exports share the local metadata mutation lock. This is a single-process guarantee, not multi-instance or external-filesystem coordination. Live MinIO/S3 interoperability and restore verification remain separate from the local signed-HTTP fixture.

## Workbench history

`GET /api/jobs/:jobId/object-storage/history` requires data-steward access when authentication is enabled. The workbench metadata area offers an explicit history load/refresh action in German and English, independent of saved metadata approvals. The export dialog additionally offers a content-bound preview and reviewed transfer.

The response includes at most 50 attempts, newest local directory creation time first, plus total count and truncation flag. It shows bucket, prefix, timestamp, confirmed/selected object counts and the last path without confirmed completion. Missing, oversized, malformed or contradictory receipts are unavailable rather than silently omitted. Reading the history never contacts S3 or retries an export; a completed receipt is not a current remote integrity check. An unfinished sending record does not establish that a process is still running. Credential fields, raw errors and the full path list are excluded from the history response.

## Reviewed export from the workbench

`GET /api/jobs/:jobId/object-storage/preview` computes SHA-256 file fingerprints locally and returns destination, dataset prefix, file count, total bytes and a revision, without contacting storage or creating an export receipt. A completed CSV review and configured S3 target are required. The frontend blocks preview/export while metadata or mapping changes are unsaved.

`POST /api/jobs/:jobId/object-storage/export-reviewed` requires `{ revision, actor, confirmed: true }`, with a non-empty reviewer name of at most 200 characters and the exact preview revision. It recomputes content hashes under the job mutation lock and rejects changed files or destinations with 409 before creating an attempt or sending objects. The receipt retains the actor and confirmed revision; the actor field is a supplied label, not independent identity verification. The workbench resets confirmation and refreshes open history after a request. Ambiguous transport outcomes are not automatically retried.

This is an evidence backup, not a public portal publication: it may include original CSV, drafts and prior local evidence. Final metadata publication signoffs are not required for a backup. The original `/export` API remains available to existing integrations without the new preview handshake; the workbench always uses `/export-reviewed`. Hashing is bounded to streaming file reads, but preview time grows with the evidence package size. External filesystem modifications or separate API processes are outside the local mutation lock guarantee.
