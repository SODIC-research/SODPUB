# Cross-dataset workflow overview

Unreleased extension after the finalized 1.145.0 source archive. **Arbeitsübersicht / Work overview** beside Service-Status connects outstanding workflow steps and server checkpoints across the workbench's loaded dataset list. This replaces the earlier **Gesicherte Arbeit / Saved work** label and extends [checkpoint discovery](cross-dataset-workbench-resumption.md).

## From discovery to the next step

By default each displayed dataset reads both existing endpoints:

- `GET /api/jobs/:jobId/workflow`: the seven-stage [publication workflow](publication-workflow.md), recommended destination, local CKAN/piveau prerequisites and retained operation inspection requirements.
- `GET /api/jobs/:jobId/drafts`: checkpoint metadata for the nine existing editor kinds, including saved, unreadable and deleted copies.

Each readable workflow shows its observation time and an **Open next step** action. Expand its checklist for processing, data review, metadata, privacy role, approvals, package and publication. Individual steps expose their statuses, evidence and navigation. CKAN and piveau retain separate prerequisites; an uncertain transfer explicitly asks for inspection in the portal preview. Navigation never retries an operation.

Page totals count readable observations, jobs with active/stopped stages and jobs without a readable workflow. These are not a completion percentage. A readable observation can itself contain unknown stages. Paused, cancelled and failed jobs remain stopped rather than being marked complete.

The workflow checkbox disables these additional reads for checkpoint-only discovery. In personal mode checkpoint reads retain the steward/admin policy. Other signed-in roles can inspect workflows subject to the existing server auditor-minimum policy; the browser never bypasses server authorization.

## Bounded reads and unknown states

| Bound | Limit |
|---|---|
| Jobs per displayed page | 20 |
| Concurrent HTTP requests across both kinds | 3 total, one shared queue |
| Inventory / workflow bytes before UTF-8 and JSON decoding | 64 / 256 KiB per response |
| Individual inventory / workflow deadline | 15 / 30 seconds |
| Page deadline with workflows / inventory only | 90 / 75 seconds |

Strict shared guards check complete response shapes and requested job IDs; inventory reads also check the current owner. Workflow revisions never authorize mutations. A failed workflow read does not erase readable checkpoint metadata for that job, or vice versa. Wrong-job, malformed and oversized responses remain unknown, never an empty or positive observation. HTTP 401/403 from either endpoint clears all earlier page results.

Explicit refresh starts a new observation. There is no polling interval inside this panel. Search/page/account changes cancel obsolete reads. Changes in displayed job IDs or lifecycle statuses also start a fresh observation; unchanged root job-list polls do not reread the page. Local checkpoint-change notifications invalidate it and require explicit refresh. Changes from other clients can remain unobserved until refresh.

Stop, close and page deadlines cancel pending requests. Stop/deadline preserve checked results while unread parts remain unknown; late responses cannot populate a stopped or different page. Search and counts cover only the currently loaded dataset list, not a separately proven complete server index. Individual observations are not a transactionally consistent multi-dataset snapshot.

Checkpoint inventories fetch no unfinished field values. Workflow responses retain the existing contract, including approval records; this overview displays stage/target summaries rather than actors or approval rationales. Responses stay in component memory and are not persisted in browser storage. Existing shared dataset access does not become tenant isolation.

## Guarded navigation and action boundaries

Workflow actions reuse ordinary busy/unsaved-input dataset-selection guards. Cancelling preserves the current job and inputs. Accepting selects the intended job and reveals the destination without restoring fields, recording an approval, queueing work or contacting a portal. Editors after CSV review require completed initial processing.

The shared navigation mechanism binds request and job IDs, waits up to 15 seconds for a mounted destination, selects the needed tab, opens enclosing details and focuses the summary, heading or form. Execution controls outside the workbench carry the exact job ID. Dataset changes and manual tab/mode/workflow navigation cancel pending destinations. Missing targets produce a notice. Per-job workflow navigation now uses the same mechanism instead of a single animation-frame scroll.

Destinations read their current context again. Approval, package and publication actions retain their own server checks and explicit confirmations. Local portal prerequisites do not prove a remote dataset exists. The workflow does not rerun ZIP-byte verification or establish legal/privacy clearance. Personal checkpoint restoration, conflicts and exact-version JSON rescue remain defined by the [checkpoint protocol](server-workbench-drafts.md).

No API route, core contract, storage record, dependency, npm script or publication gate was added. Bounded checks and remaining limits are recorded in the [dated verification](../research/workflow-overview-verification-2026-10-22.md).
