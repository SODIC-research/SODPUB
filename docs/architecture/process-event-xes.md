# XES export of retained process observations

Unreleased after finalized **1.145.0**. The existing checked [single-case export](process-event-log.md) and [explicit multi-case collection](process-event-collections.md) now support **XES** in addition to JSON/CSV. Source compilation and static inspection are separate from **deferred functional, XML-schema, browser and downstream-import verification**. See the [implementation record](../research/process-xes-implementation-2026-10-24.md).

## Download and source binding

In the service dashboard's **Retained audit history**, select one exact job UUID and use **XES** under the process-event export. For multiple cases, pin 2–50 explicitly selected UUIDs and one common retained audit head in **Export process events across datasets**, then select **Checked observations as XES**. A download does not start a job, collect new events, mutate audit records or publish anything.

The existing endpoints accept `format=xes`:

```text
GET /api/ops/audit/process-log?jobId=<lowercase-job-uuid>&format=xes&through=<head-sequence>
POST /api/ops/audit/process-log/collection
```

The POST body retains the same explicit `caseIds`, `storeId`, `through` and `headSha256` selection plus `format: "xes"`. JSON remains the default. Roles, checked record reads, source-head pins, selection SHA-256, source budgets and collection reservation are shared with the existing export path. There is no separate unverified event source or generated example log.

Responses contain UTF-8 XML with MIME **`application/xml`**, extension **`.xes`** and `X-SODPUB-Process-Schema: sodpub-process-xes-1`. Existing source-store/head/hash and exact-file SHA-256 headers remain required. A collection additionally returns its selection SHA-256; a single case returns `X-SODPUB-Process-Case` for the exact requested UUID. The browser checks these bindings, MIME, complete bounded length and the hash of every downloaded byte before creating a download. Obsolete account/API/selection responses are discarded. It performs no XML-schema validation or analysis-tool import.

## Observation mapping

The adapter uses XES 2.0 log/trace/event structure and declared Concept/Time extensions. The public [IEEE Task Force schema reference](https://www.tf-pm.org/resources/xes-standard/for-researchers/ieee-1849-2016-xes/definition) links the [2016 XML schema](https://www.tf-pm.org/upload/1581071084733.xsd); that schema has no target namespace and requires an event classifier scope. The serializer follows those choices. This implementation does not claim certification or conformance to every revision of IEEE 1849.

| XES element/attribute | SODPUB meaning |
|---|---|
| Log | One checked retained source/head and one explicit case selection. No fresh export timestamp is inserted. |
| Trace `concept:name` | Exactly one requested local job UUID, including selected cases with no retained events. Case existence/business completion remains unassessed. |
| Event `concept:name` | The exact original audit event type, without translation or business-activity aggregation. |
| Event `time:timestamp` | The local **audit-retention observation time**, normalized to UTC XML date/time. It describes the retained observation, not independently measured task execution or reviewer effort. |
| `sodpub.recorded_at` | The unchanged original retention timestamp string. |
| `sodpub.source_timestamp` | Optional original observed core-step timestamp, kept separately from retention time. No fallback or lifecycle pairing is inferred. |
| `sodpub.event_id`, `sodpub.audit_sequence`, `sodpub.audit_sha256` | Original record UUID, global audit sequence and hash of the full original source record. The source body is omitted. |
| `sodpub.*` context | Only the same bounded prepare/complete, local/Zeebe, attempt, intent, control and review-origin fields as the checked JSON/CSV projection. |
| Trace count/empty/regression attributes | Actual selected event count, explicit empty-case flag and observed timestamp regressions within that case. |
| Log source/schema/selection attributes | Source store/head/hash, selected source bytes/counts, projection/adapter identifiers, optional collection selection digest and explicit observation semantics. |

The standard [Concept extension](https://www.tf-pm.org/resources/xes-standard/about-xes/standard-extensions/concept) defines case/activity names, and the [Time extension](https://www.tf-pm.org/resources/xes-standard/about-xes/standard-extensions/time) defines date/time attributes. SODPUB's mapped events are **retained audit observations**, so the log and UI explicitly state that timestamp interpretation. Custom keys use the plain `sodpub.` prefix, outside standard extension key spaces.

Traces follow the selected case order; collection IDs are already sorted canonically. Events within each trace remain in increasing **audit sequence**, even if clocks regress. Grouping cases into traces changes cross-case physical adjacency; the original global sequence remains an event attribute so consumers can recover that ordering. No clock sorting, synthetic event, lifecycle extension, start/complete interval, actor or duration is added. Optional original activity names containing words such as `started` remain ordinary unchanged names, not separately inferred lifecycle transitions.

XES 2.0 permits [empty traces](https://www.tf-pm.org/resources/xes-standard/for-researchers/first-xes/definition). Selected empty cases therefore remain actual empty traces with zero-event metadata. They do not receive a fabricated event. Empty traces and custom metadata may be handled differently by downstream tools; their compatibility remains unverified.

## Lossless text and complete-output bounds

The serializer escapes XML markup and quotes, and writes numeric references for tab, newline and carriage return so attribute normalization cannot silently alter activity text. XML 1.0-forbidden characters, unpaired UTF-16 surrogates or an unrepresentable XML date refuse the **whole XES** with HTTP **422**. A source-step timestamp that would need normalization is also refused, preserving its original canonical UTC spelling. The UI explains that JSON can preserve the original observation. There is no replacement, trimming or truncated success.

Complete single-case output remains limited to **8 MiB / 10,000 events**; collections remain **16 MiB / 20,000 events / 50 cases**, with at most 10,000 events per case and 64 MiB selected source records. UTF-8 output bytes are counted while constructing XML, before any successful response. XML expansion can exceed a limit even when JSON/CSV fits; that returns **413**. The exporter retains its complete-case/selection guarantee and never returns a page-sized substitute.

The exact same checked source/selection yields deterministic serialization in source: fixed attribute/order/line-ending choices, no export-time random value and unchanged source references. This property has not been verified by executing exports. A file checksum is not a signature, complete ledger replica, proof of current source/job state, independent broker trace or scientific effectiveness result. OCEL, curated activity semantics, conformance/variant/duration analysis and the empirical study remain separate work.
