# Checked process-event collections

Unreleased implementation after finalized **1.145.0**. The service dashboard can export **2–50 explicitly selected audit cases** through one retained store/head/hash as JSON or CSV. This extends the [single-case exporter](process-event-log.md) and supplies technical inputs for later analysis. No study, participant measurement, process-mining result, case-completion inference or automatic activity reconstruction is performed.

## Workbench flow

Open **Service status → Retained audit history → Export process events across datasets**. Enter lowercase case UUIDs, one per line or comma-separated; the current single-job audit filter can be added explicitly. Duplicate identifiers and invalid/beyond-limit selections are refused. The browser sorts valid IDs before submission rather than silently dropping a case. It does not invent an all-datasets selection from a visible page.

Choose **Pin selection and audit snapshot** to retain the last eligible audit observation's store UUID, head sequence and exact head hash alongside that selection. The applied case list and boundary remain visible. Automatic status refresh does not move this pin. Edit the case list or explicitly pin the latest status again to choose another scope/prefix. A changed API/account/store context invalidates the old visible selection and cancels obsolete downloads.

Download the checked JSON collection or CSV event rows. No job is started, no audit/domain record is changed, no server export is retained and no portal/SQL history is queried. The browser offers cancellation. A rejected or failed export is not automatically retried.

Case UUIDs identify retained audit scopes. Job existence/current availability is deliberately **not assessed**; historical audit cases can outlive a job directory. JSON preserves every explicit selected UUID, including cases with no retained events. Such absence proves neither absence of activity nor presence/absence of a dataset.

## API and fixed source

```text
POST /api/ops/audit/process-log/collection
Content-Type: application/json
```

The object contains exactly `caseIds`, `storeId`, `through`, `headSha256` and optional `format` (`json` or `csv`, default JSON). IDs must be distinct lowercase UUIDs in ascending order. `through` is a nonnegative safe integer; hash is null only for sequence zero. All four selection fields are required, and the request is bounded to 8 KiB. See the [generated specification](../api/openapi.json) for the complete schema.

Auditor-or-higher access follows the existing optional authentication policy; local mode remains usable. One collection can execute at a time per registered API instance. Another collection receives 409 and must be requested again explicitly. There is no distributed export reservation or queue.

The API validates the selected store and the exact retained head record, then selects event-kind records for each explicit case at or before that same head. Each selected immutable record is read through the audit ledger's checksum/schema path and compared to its indexed ID, case, sequence, type and timestamp. The source is rechecked before serialization. New appends are allowed and excluded from the fixed prefix. A missing/mismatched/damaged source fails the complete export; no successful partial response is sent.

The ledger verifies its whole chain at initialization. Collection export rechecks its anchor and selected records, not every intervening record from other cases. Projected rows reference full original-record hashes but omit those bodies, so a download alone is not a portable replica or independent verification of the complete ledger chain.

## JSON, CSV and XES

The later [XES adapter](process-event-xes.md) projects the same checked selection as one trace per selected case, including empty cases, with explicit audit-observation semantics. It preserves global sequence as an event attribute while grouping events by trace. XES uses the separate `sodpub-process-xes-1` response marker; browser checks include XML MIME and the same exact file/source/selection pins. XML-schema and downstream-import checks remain deferred.

JSON uses `sodpub-process-event-collection-1` and includes:

- The exact selected case list and source store/head/hash, plus counts/bytes of selected source event records.
- One case summary per selected UUID, including event count, source bytes, per-case clock regressions and first/last sequence (null for an empty case).
- All projected events in strictly increasing **global audit sequence**, preserving gaps from unselected records.
- Descriptive total activity counts, empty-case count and clock regressions across the selected global order.
- Explicit point-event/local-retention semantics, omitted actors/payloads, unassessed case existence and `completeBusinessHistory: false`.

The bounded event projection remains the single-case projection: exact original event type/ID/record hash, retention timestamp and optional observed step timestamp, prepare/complete operation, local/Zeebe coordinator, attempt, intent, stop action and review origin. It never spreads arbitrary payload fields, rationales, individual decisions, CSV cells or URLs. Submitted review does not establish an independent human assessment. Neither timestamp field is a measured task duration or reviewer effort.

CSV uses quoted UTF-8 fields, comma separators and CRLF. Its 21 columns extend the single-case event columns with `selection_sha256` and `selected_case_count`. Each event row repeats source and schema/timestamp semantics. An empty case has no synthetic event row; an entirely empty selected history produces only the header. Use JSON to retain the complete selected-case inventory, including empty cases. CSV content is not represented as an XES or OCEL adapter and downstream importer compatibility remains unverified.

## Binding and download checks

`selectionSha256` hashes the exact UTF-8 JSON string:

```text
JSON.stringify([storeId, through, headSha256, caseIds])
```

This binds the sorted selection and source boundary. It is separate from the SHA-256 of the exact downloaded file bytes. No fresh export timestamp is inserted into the collection, so repeated serialization of the same unchanged checked prefix/selection has the same bytes for its chosen format; runtime repeatability still needs verification.

Successful responses use no-store and expose `X-SODPUB-Export-SHA256`, `X-SODPUB-Audit-Store`, `X-SODPUB-Audit-Head-Sequence`, `X-SODPUB-Audit-Head-SHA256`, `X-SODPUB-Selection-SHA256`, `X-SODPUB-Process-Schema` and exact `Content-Length`. The head hash header uses `none` for sequence zero. The client checks MIME, declared length/limit and every pin, streams bounded bytes before decoding, hashes all downloaded bytes and independently computes the selection digest before saving. JSON additionally passes a shared guard for complete selected scope, event/case/count/order relationships and declared semantics. CSV receives byte/header binding checks; no browser CSV semantic parser or downstream-ingestion proof is asserted.

The existing single-case response gains the head-hash header. Its serializer/projection remain unchanged in static source comparison. Its browser download now uses the same bounded byte reader, checks the exact head hash, and refuses saving a response after an account/API/case-filter context change. This source comparison is not a functional compatibility test.

## Bounds and deferred verification

The complete selection permits 50 cases, 20,000 total events, 10,000 events per case, 64 MiB of selected original source event records and 16 MiB of output. The retained head record is checked additionally at the beginning/end; it is not counted as another selected event. A limit failure returns 413 before delivery. No page-sized or silently truncated collection is substituted.

Server/browser deadlines are 120 seconds. Server cancellation is cooperative between pages and record reads; an in-flight filesystem read or synchronous serialization need not stop immediately. Cancelling export does not cancel any processing job. Ordinary audit/HTTP availability checks remain separate from feature verification.

No functional, browser, fixture, concurrency, cancellation, corruption, downstream-import or compatibility tests were run or added at the maintainer's request. Build/type/OpenAPI and static comparison observations are documented in the [implementation record](../research/process-event-collection-implementation-2026-10-24.md). The XES source adapter is connected separately above. OCEL, curated business semantics, conformance/variant/duration analysis, independent broker histories and the actual empirical study remain separate work.
