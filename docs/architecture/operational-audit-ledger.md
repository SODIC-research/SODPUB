# Retained operational audit and database delivery

The Unreleased [process-event exporter](process-event-log.md) now offers source-checked single-case JSON/CSV snapshots and later [explicit multi-case collections](process-event-collections.md), with browser-verified file/store/head/hash/selection. Actual API step callbacks also retain prospective step/attempt/intent observations. The exporter preserves point-event/retention-time semantics, omits raw payloads/actors and does not backfill old histories or establish complete business execution, task durations or research effectiveness. Functional/export checks remain deferred.

Working-tree implementation, 2026-10-18, after source version 1.144.2. Functional, database, crash/recovery and browser tests are deferred. Compilation is not evidence of successful replay or exactly-once business operations.

The API now retains its existing operational audit calls in the persistent data directory before acknowledging those audit calls. PostgreSQL is an optional asynchronous projection. A database outage no longer has to interrupt local analysis, reviews, metadata editing or API initialization. The database can receive retained records after it becomes available again.

This covers the existing job snapshots, workflow events, reviewed decisions, ontology/mapping reviews, metadata changes, approval/freeze actions, connector results and downloads that already call the shared audit logger. It does not invent missing events, reconstruct earlier decisions or replace the per-job evidence package. Frontend usage analytics retain their separate existing store and are not routed through this ledger.

```mermaid
flowchart LR
  A[Existing workflow and API audit calls] --> L[Retain record and checked head]
  L --> R[Return local acknowledgment]
  L --> V[Operator history and status]
  L --> Q[Background delivery]
  Q --> B[Confirmed PostgreSQL destination]
  B --> T[Transaction: receipt and SQL projection]
  T --> C[Persist local delivery cursor]
  C --> Q
```

## Local ownership and record format

One API process owns each data directory. This is not a distributed ownership lease. The existing Docker data volume now also retains:

```text
data/.audit/
  ledger.json
  entries/
    <12-digit-sequence>-<record-uuid>-<sha256>.json
```

Each immutable record binds its schema, store UUID, record UUID, sequence, local UTC recording time, previous record hash and a body:

- `job`: a lifecycle-manifest snapshot;
- `event`: the existing event type, job or non-job scope and payload;
- `review`: one validated job's submitted decision batch.

Record data can include reviewed target values, rationales, dataset names and operational file paths. The directory is operational data and is **not automatically added to a public dataset ZIP**. It can contain information from multiple jobs. A reviewer/operator can explicitly inspect and download one verified record through the dashboard.

Records and metadata use flushed temporary files and same-directory rename. The metadata checkpoint retains the acknowledged chain head and the last acknowledged database-delivery prefix. Startup verifies record schemas, sequence continuity, store identity, SHA-256, previous-hash links and checkpoint references. A record published before a crash but before the head checkpoint/HTTP acknowledgment is adopted when its complete chain verifies. Missing or changed acknowledged records block further append/delivery. They are not silently dropped or replaced.

After verifying the retained history, startup removes only recognized unpublished temporary files produced by this writer. Unknown files, linked/junction directories and unsupported records block the ledger. Published records are never automatically deleted.

The hash chain detects retained-history damage under this local model. It is not a digital signature or an independently trusted, append-only storage system; someone controlling the data directory can replace records and checkpoints. Flushing and rename do not guarantee survival of hardware failure or every filesystem's power-loss behavior.

## Capacity and availability

`SODPUB_AUDIT_MAX_MB` defaults to **512 MiB**, accepts integers from 16 to 32768 and is passed through the root Compose file. The limit counts committed record JSON bytes, not all filesystem allocation or a reserved disk quota. There are at most 100,000 retained records, at most 32 MiB per record and at most 256 KiB in ledger metadata. Delivery-target history retains twenty previous bindings in addition to the current binding.

Capacity exhaustion rejects additional audit writes instead of deleting old records. Back up the complete data directory and increase the configured capacity where appropriate. No automatic archival/pruning policy is introduced. Monitoring reports local corruption/write/capacity problems separately from a delayed database mirror.

Domain files, connector calls and audit storage do **not** share one transaction. A domain action may already have happened when its subsequent audit write fails. Inspect the actual job, approval or publication state before repeating the domain action. The local execution coordinator additionally preserves its own intent/decision journal and does not turn an already generated package into a failed job because an operational audit write failed. Such a failure does not establish complete audit coverage; the package and execution evidence remain separate authorities.

## Destination binding and explicit delivery scope

PostgreSQL configuration retains the existing `DATABASE_URL` or `POSTGRES_*` variables. The normalized destination identity covers host, port, database and database user. Password changes do not change that identity. DSNs, passwords, SSL keys and driver error text are not returned by audit-status endpoints. The label exposes host/database/user only to the existing authorized operator/auditor routes. This is configuration binding, not cryptographic identification of a remote database server.

An empty new ledger adopts an explicitly configured database. If history already exists without a binding, or a configured destination differs from the retained binding, delivery waits for operator confirmation. Disabling PostgreSQL retains both local history and the old binding/cursor. Re-enabling the same destination resumes the retained prefix policy.

The destination preview includes record counts, current target and a revision. An operator confirms that exact revision with a self-declared actor and rationale, choosing:

| Scope | Behavior |
| --- | --- |
| `pending` | Continue after the existing handled prefix. On a changed destination, that earlier prefix is **not** copied or claimed as delivered to the new destination. |
| `all` | Begin at the complete retained local history. Already committed records at the receiving database are recognized by their transaction receipts. |

New records or delivery progress can change the revision and require reloading the preview. Binding waits for an active delivery batch to stop before changing metadata. The current binding retains its starting sequence; history before that point is not proof of delivery to the current target. There is no automatic retargeting, record skipping or ledger deletion control.

This control uses the existing optional bearer token and role-header model. Reading requires auditor or a higher role; changing delivery requires operator/admin. The actor text is not independently authenticated identity. Participant study consent, portal approval and metadata/privacy/freeze decisions are not implied by database-destination confirmation.

## SQL transaction receipts and restart

Each delivery uses one database transaction to insert a stable receipt into `sodpub_audit_deliveries` and apply the record to the existing job/event/review tables. The receipt binds record UUID, store UUID, sequence and content hash. A repeated committed record verifies that receipt and does not apply its projection again.

The local cursor advances only after SQL commit returns. If SQL committed but the response/cursor write was lost, delivery retries the same record; the SQL receipt prevents another event insertion or review update. This deduplicates delivery of the **same retained record**. Separate domain commands still produce separate records; it is not exactly-once execution of CKAN/piveau publication or any other business operation. Replay does not repair SQL rows manually changed/deleted while their receipt remains; consistency of database backups and any administrator repair is separate work.

Review batches are projected atomically with their receipt using one JSON recordset statement. Their `decisionOrigin`/SQL `decision_origin` distinguishes `automatic` policy results, `submitted` review requests and `unspecified` older/caller-unknown origins. A submitted request can be bulk/API automation; it is not independent evidence of a person judging every proposal. Existing SQL rows keep an unknown origin instead of being relabeled human-reviewed. Event timestamps use local recording time, not delayed delivery time. Non-UUID scopes such as `evaluation` are stored in `scope_id`, avoiding invalid inserts into a UUID job column. Job snapshots refuse to overwrite a newer `updated_at` with an older snapshot. The SQL installation adds the scope/origin columns and delivery table without clearing existing rows. The schema contract is `sodpub-postgres-audit-contract-2`.

The consumer checks for work every five seconds and processes at most fifty records in a batch, continuing successful batches without waiting for another interval. It uses bounded PostgreSQL connection/query/statement timeouts. Normal database/storage failures leave the cursor unchanged and retry later. A conflicting receipt stops automatic delivery until an operator has investigated and explicitly requests retry. A conflicting store/sequence is never silently overwritten.

Startup does not wait for PostgreSQL schema initialization or delivery. The optional audit Compose overlay starts PostgreSQL before the API but no longer waits for database health; the API's local ledger remains usable while the database starts or recovers. Other existing service probes still report database availability independently. Shutdown stops the consumer after its active record and preserves pending history/cursor for restart.

Restore `.audit` as a complete directory, including metadata and all records. Do not concurrently fork the same store identity into multiple writers: divergent reuse of its sequence can correctly conflict with existing SQL receipts. No automated backup restoration or conflict repair is implemented here.

## API and workbench

| Route | Purpose |
| --- | --- |
| `GET /api/ops/audit` | Local integrity/capacity, head/cursor, target preview, binding history and delivery status. |
| `GET /api/ops/audit/entries` | Newest-first headers; `limit` 1–500, exclusive `before` sequence, exact `jobId`/scope and optional `kind` filters. Bodies are omitted. |
| `GET /api/ops/audit/entries/:recordId` | Verify a known record hash and return its complete immutable content. |
| `POST /api/ops/audit/delivery` | Confirm revision, target/scope, actor/rationale and `confirmed: true`; return 202, not a claim that delivery completed. |
| `POST /api/ops/audit/delivery/retry` | Request retry at the already bound destination; return 202 without changing the target. |
| `GET /api/jobs/:jobId/audit-events` | Existing event shape, merging retained local events with bounded available legacy SQL history; includes source/availability/truncation information. |

`enabled` retains its older meaning of PostgreSQL configuration. Local retention can return nonempty events with `enabled: false`; `localEnabled`/`retained` distinguish that behavior. The legacy event view can include up to 500 retained and 500 SQL events before deduplication. `truncated` marks an incomplete view; local record pagination is available separately. Unreachable historical SQL rows cannot be reconstructed from a newly created ledger and are not claimed as locally retained.

The service dashboard includes an audit observation and a dedicated history/delivery panel. It shows local count/bytes, undelivered count, target, confirmation controls, paginated headers, verified details and single-record JSON downloads. Raw detail rendering is limited to 8,000 characters; explicit download retains the full canonical record with two-space JSON indentation and no trailing newline, matching the displayed record checksum rather than hashing the API's observation wrapper. A local-only undelivered count is not treated as a service failure. Database backlog beyond thirty seconds is reported separately from local storage failure. An available ledger or bound target does not establish successful domain work.

## Remaining work

Functional/recovery tests, real PostgreSQL replay/uncertain-commit checks, UI verification and retention/backup procedures remain to be exercised. Multi-process ownership, stronger transactions across domain data and audit, independently trusted signatures and an archival policy remain architectural extensions. Real Zeebe execution is still separate and simulated worker dispatch remains unchanged.
