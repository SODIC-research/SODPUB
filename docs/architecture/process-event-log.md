# Checked process-event export

Status: **Unreleased implementation; functional/export/browser checks deferred**. Working-tree source version is 1.145.0, with the finalized archive unchanged. The later [XES adapter](process-event-xes.md) connects both export scopes, with compilation separate from deferred schema/import checks. A later [checked multi-case collection](process-event-collections.md) adds one common source pin, explicit empty-case summaries and bounded browser downloads. This guide describes the single-case format and semantics; neither path conducts the empirical study or claims measured effectiveness.

## Export one retained case

Open the service dashboard's **Retained audit history**, apply one exact job UUID as scope and expand **Export process events for this job**. Download JSON, CSV or [XES](process-event-xes.md). XES uses a separately documented adapter with the same checked source projection; schema/browser/downstream-import verification is deferred. The exporter includes all retained event records for that case through the displayed audit head, regardless of the visible 30-record page or record-kind filter. It does not export all datasets together or include non-job scopes such as `evaluation` as fabricated dataset cases.

The browser pins the displayed store identity and inclusive head sequence, checks the complete returned file bytes against the server's SHA-256 and checks the returned store/head before triggering the download. The checksum appears with the success message. File names include case ID, source store ID and head sequence. This is a local download; it performs no portal transfer, SQL query or new audit write.

API:

```text
GET /api/ops/audit/process-log?jobId=<lowercase-job-uuid>&format=json&through=<head-sequence>
```

`format` is `json`, `csv` or `xes`, default JSON. `through` defaults to the current retained head; an explicit existing sequence, including zero, pins an older prefix for reproducible repeated exports. Auditor-or-higher access uses the existing optional API token/role model. The response is not cached and includes `X-SODPUB-Export-SHA256`, `X-SODPUB-Audit-Head-Sequence`, `X-SODPUB-Audit-Store` and `X-SODPUB-Audit-Head-SHA256` (the latter uses `none` at sequence zero). The digest covers exact UTF-8 response/download bytes, including line endings; it is not a digital signature or independent timestamp attestation.

## Case/event semantics

| Element | Meaning |
| --- | --- |
| Case | Exactly one local job UUID; later semantic/metadata/approval/publication calls can belong to the same retained job |
| Activity | Exact original audit event type; no invented business taxonomy or reconstruction of missing steps |
| Event ID | Original retained audit-record UUID |
| Order | Increasing local audit sequence, preserving gaps caused by other jobs or non-event records |
| `recordedAt` / `recorded_at` | Local audit-retention time, present for every exported event |
| `sourceTimestamp` / `source_timestamp` | Optional core-step wall-clock timestamp retained by actual progress instrumentation; not an independent measurement |
| `executionAttempt` / `execution_attempt` | Optional bounded attempt within a computational section |
| `intentEpoch` / `intent_epoch` | Optional explicit intent generation, distinguishing restart authorization after retry/resume |
| `operation` / `coordinator` | Optional bounded `prepare`/`complete` and `local`/`zeebe` context |
| `action` / `control_action` | Optional bounded pause/cancel/resume context |
| `reviewOrigin` / `review_origin` | Observed automatic/submitted/unspecified review mode; submitted does not prove an independent human assessment |

These are **point observations**, not automatically paired start/complete intervals. The exporter does not infer case completion, reviewer identity, measured effort, task duration, process conformance or missing activity. It preserves ingestion order even if wall-clock timestamps go backwards, and JSON reports the observed number of such regressions between consecutive case events. Activity occurrence counts are descriptive counts of retained observations, not performance or quality results.

The API executor now records `execution.step.<step>.<status>` observations from its actual awaited core callbacks, with operation, attempt, intent epoch, source-step timestamp and coordinator. A new step's start is recorded only after its stop checkpoint passes; a completed step is observed before a later pause/cancellation is applied. Existing control, review, binding and publication audit calls remain part of the case. These additional step observations are prospective: old runs are not backfilled from generated contracts or reconstructed logs. CLI/evaluation callers without this API executor do not automatically produce this operational history.

## Selected source verification

The exporter captures a fixed store/head, verifies its anchor record and selects only event-kind records for the exact case at or before that head. Every selected immutable record is then read through the audit ledger's checked read path, verifying its original checksum/schema and agreement with the indexed case/sequence/type/timestamp before any successful response is sent. New concurrent appends do not change the selected prefix.

JSON contains `sodpub-process-event-log-1`, the requested case ID, checked source head/hash, selected record count/bytes, explicit semantics, event counts, exact activity counts and the projected events. Each event references the SHA-256 of its **full original audit record**, not a hash of the projected row. Inspection against the retained store is needed to recompute that source-record hash; the export omits the original body. It is not a portable replica or independent proof of every intervening chain record from other cases. The underlying ledger validates its full chain at initialization; export rechecks the anchor and selected records.

The single-case export is bounded to 10000 events, 64 MiB of selected source records and 8 MiB of output. One retained anchor is checked additionally. Oversized cases return 413 before download instead of silently exporting a partial case. Damaged source records fail closed through the audit ledger. An empty case is represented explicitly in JSON with zero events; absence of retained events does not prove absence of business activity or existence/nonexistence of the requested job. The separate collection path enforces both per-case and complete-selection bounds.

CSV uses quoted UTF-8 fields, comma separators and CRLF line endings, with one row per event. Every event row repeats the source store/head/hash, log schema and timestamp/event semantics. It preserves empty optional fields. An empty CSV contains only its header; use JSON to retain the full empty-case snapshot receipt. No synthetic placeholder event is added.

## Bounded content projection

The exporter never spreads arbitrary event payloads into output. It projects only the declared enums, positive bounded attempt, a checked epoch hash and an ISO source-step timestamp. Actor names, rationales, individual decisions, CSV cell values, URLs and other arbitrary payload fields are omitted. Activity names remain the original event-type strings. The raw per-job job/review records and other datasets are not included.

The audit ledger receives calls rather than sharing a transaction with domain files. Calls can fail, integrations can have uncertain outcomes and old database-only history can predate local retention. The export uses only checked locally retained records, not a mixture of those records and unverified legacy SQL history. Its machine-readable semantics explicitly set `completeBusinessHistory: false`. A downloaded log must not be described as complete execution evidence or an independently verified broker trace.

Actual step recording adds audit records and consumes the existing ledger capacity; the service dashboard exposes that capacity. It does not prune older history. [Workflow control](workflow-control.md), [retained audit](operational-audit-ledger.md), initial scientific package evidence and broker acknowledgements keep their separate responsibilities.

## Verification boundary

The dated [implementation and compilation record](../research/process-event-log-implementation-2026-10-18.md) identifies the completed static checks and deferred runtime work.

TypeScript builds, frontend compilation and OpenAPI generation check static integration only. Functional fixture exports, browser download behavior, snapshot races, corruption/limit behavior, downstream import compatibility, broker behavior and scientific use remain untested in this increment, following the maintainer's request to defer tests. No empirical observations or process-mining results were collected. Multi-case JSON/CSV export is now implemented separately, with tests deferred. The [XES adapter](process-event-xes.md) is now connected separately, with schema/import checks deferred. OCEL adapters, a curated business activity taxonomy and dedicated conformance/variant/duration analyses remain future extensions.
