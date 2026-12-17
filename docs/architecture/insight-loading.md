# Demand-scoped workbench report loading

Later Unreleased [evidence profiles](evidence-profiles.md) additionally control the selected readiness/research reference URLs. Dataset scope keeps the fixed hook order but supplies no URL for intentionally excluded frontend/maintainability/API-router report bundles. Cards explain the omission separately; idle excluded reads do not become failed requests or completed checks. Domain reports and the original run log remain independently requested. Full and absent choices keep the original demand behavior. The [source/compilation record](../research/evidence-profile-workbench-implementation-2026-11-06.md) does not replace deferred browser acceptance.

**Unreleased; source implementation, browser/runtime checks deferred.** This extends the [dataset work areas](workbench-areas.md) with controlled loading of the selected workbench's generic JSON reports. No new client pool/hook/reader/status component, browser sequence or fixture was exercised as verification. Functional/auth/resource/browser acceptance remains scheduled for 23–30 November 2026.

Previously, selecting a dataset started the generic artifact, validation, graph, diagnosis, readiness and research reads even when their views were hidden. The inline hook ignored some late fetch callbacks but did not abort network/body work, bound JSON bytes or recheck context after asynchronous JSON decoding. A prior response could also remain visible during the render before the new effect cleared its state.

The replacement keeps these existing API endpoints and their separate business gates. It supplies only the reports used by the current view:

| View | Generic reports requested |
|---|---|
| Steward | Artifact inventory, data dictionary, quality before/after |
| Expert overview | Artifact inventory, quality before/after, original run log |
| Evidence | Artifact inventory/access |
| Quality | Quality before/after/delta, package validation; metadata SHACL report after CSV completion |
| Review | Stewardship report and data dictionary |
| Graph | Existing graph integration and preview |
| Readiness | Existing readiness-route inventory and diagnosis |
| Research | Existing research-route inventory and original run log |
| Metadata/semantics/publication/docs | No additional generic report group |

**Saved publication metadata remains requested after initial CSV completion in every view**, because the retained metadata editor and explicit RDF URL proposal need it. Other editor/status/operation components have their own clients; their reads are not routed through or globally limited by this pool. The root job-list/review polling is unchanged. This is a scoped dataflow improvement, not a total frontend request or memory quota.

## Admission, body and cancellation bounds

One pool belongs to one `InsightPanels` instance, including its view/job/access transitions. It admits at most **three active** generic reads and **sixteen waiting** entries in FIFO order. A queued abort removes/rejects its own entry; an admitted token is released once after the full task, body cleanup and JSON decode settle. A cancelled/late old request cannot create an extra free slot. Queue overflow is an explicit busy result, without automatic retry.

Each request has a cooperative **45-second deadline including queue time**. Use `cache: no-store`, `redirect: error`, ordinary request authentication headers and JSON accept. Treat 404, 401/403 and 429 separately; reject unsuccessful or non-JSON responses. Read at most **8 MiB of returned response-body bytes** before UTF-8/JSON decoding; a larger declared Content-Length is refused before body collection. Browser decompression, internal network buffers, concatenation, strings/parsed objects, retained completed responses, other clients and process RSS are outside this byte bound. A growing chunk can be received by the browser before the application refuses it.

View/job/access/revision changes abort obsolete hooks. Response readers are cancelled/released in `finally`; a pool slot remains held until that task's cleanup settles. Browser cancellation does not prove immediate server cancellation, undo started backend work or supply a hard network/parser kill. Synchronous decode/parsing can finish before the next cancellation checkpoint. No timeout-based fake slot release, retry, publication, lock takeover or history mutation is added.

## State and current context

The hook binds URL, original request-header identity and requested revision. During render it exposes only state with that exact key; a previous request's data is hidden immediately. A separate current-key reference and local abort signal guard updates before admission, after byte/JSON processing and when handling errors. Returning to an earlier URL does not reactivate an aborted request. No cross-job/account cache or persistent storage is introduced.

States distinguish not requested, queued, loading, JSON loaded, missing, denied, oversized, busy, timed out and unreadable. **JSON loaded is transport completion, not business-schema validation, dataset quality, a model/approval decision, portal readiness or an evidence receipt.** Existing typed consumers and their business checks retain their own scope. Generic diagnostic JSON is not assigned a new scientific score.

The bilingual status section lists only the generic reads currently requested, with counts and successful observation times. Inactive groups are not counted as missing or successful. It displays fixed report labels, not raw header/context keys or response payloads. Readiness/research labels retain their existing inventory labels. Individual editor/API/operation state remains separate.

An explicit **Reload view data** changes the local request revision, refreshing currently demanded generic reports and saved metadata. Busy processing and existing registered dirty states block that action so it cannot casually replace active draft input. Pending reads disable repeated clicks. This reload is not the existing semantic assessment, publication preflight, package refresh or portal transfer. Required domain checks and confirmations remain explicit in their editors.

The metadata editor treats queued and actively reading metadata alike as loading. Existing workflow capability observations remain available while a publisher edits its own form; this work does not reintroduce the portal self-blocking problem addressed by the area integration.

## Completion obligations

Source compilation and raw byte/hash observations do not prove actual request counts, queue fairness/settlement, cancellation timing, limit enforcement, stale-data exclusion or absence of editor regressions. Final-window verification must cover rapid view/job/account/revision changes, queued/admitted timeout/abort, late byte and parser completion, failed/redirected/oversized/invalid responses, old/current metadata drafts, explicit refresh barriers, every demand row above and complete Node/Docker CSV/semantic/portal workflows. No API/core/dependency/container/version changes are introduced. See the [implementation record](../research/insight-loading-implementation-2026-10-31.md).
