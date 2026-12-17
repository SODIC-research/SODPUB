# Resume saved work across datasets

Implemented as an Unreleased working-tree extension after the finalized 1.145.0 source archive. Open **Arbeitsübersicht / Work overview** beside **Service-Status** in the action sidebar. The original label was **Gesicherte Arbeit / Saved work**. The entry point now also connects the [seven-stage workflow and portal prerequisites](cross-dataset-workflow-overview.md).

The sections below describe checkpoint discovery. Their inventory-only read bounds apply when the additional workflow checkbox is disabled. With workflows enabled by default, both request kinds share three total concurrent requests and a 90-second page deadline, and displayed lifecycle changes also refresh the page. See the linked extension for workflow authorization, response data and observation limits.

## Search and observations

Search the loaded dataset titles, CSV filenames or job identifiers. Search is applied explicitly. Results are ordered by creation time and identifier and divided into pages of at most 20 datasets. Opening a page reads its checkpoint metadata; other pages are not scanned in advance. Counts describe the displayed datasets, not an installation-wide completed scan.

Each dataset shows saved-input, unreadable-section and deletion counts, observation time and the corresponding editor kinds. No unfinished field values, notes or checkpoint actors are fetched by this overview. An empty observation remains separate from removed copies, unreadable sections and a failed whole-dataset read. The nine existing checkpoint kinds and their server formats are unchanged.

This is a browser composition of the existing `GET /api/jobs/:jobId/drafts` endpoint, not a new server index. It inherits the workbench's currently loaded job list; it does not independently prove that every server dataset has been discovered. Each response is checked against the shared inventory guard, requested job and authenticated owner before display. Personal mode reads only the current account's checkpoints; local/shared mode labels the shared installation copy. Existing dataset access remains shared rather than becoming tenant isolation.

| Read bound | Limit |
|---|---|
| Datasets per page | 20 |
| Concurrent inventory requests | 3 |
| Inventory response before UTF-8/JSON decoding | 64 KiB per dataset |
| Individual request deadline | 15 seconds |
| Complete page deadline | 75 seconds |

There is no interval polling in this panel. Explicit refresh starts a new observation. Search/page/job-list/account changes cancel obsolete reads; closing cancels pending work. **Stop checking** preserves already checked rows while leaving unread rows unknown. Local checkpoint-change notifications invalidate the page and require another explicit read. An HTTP 401/403 clears all previously displayed page observations rather than keeping another scope's positive results visible. Other failed reads remain unknown individually.

The server independently observes nine fixed metadata records without acquiring domain/source/target computation locks. Neither the page nor each inventory is a transactionally consistent multi-record snapshot. A saved checkpoint is not evidence that its context remains current, its fields were applied or publication was approved.

## Continue in the correct editor

**Inspect draft in editor** first uses the ordinary dataset-selection busy and unsaved-input guards. Cancelling preserves the selected dataset and unfinished inputs. Accepting selects the requested dataset and opens its corresponding checkpoint section; it does not copy checkpoint fields into the form. The normal fresh-context read, restore confirmation and separate domain submission still apply.

Navigation is bound to a request and job identifier. It waits up to 15 seconds for a mounted target, opens enclosing details, selects the necessary workbench tab and moves keyboard focus to the checkpoint summary. A different dataset or manual tab/mode navigation cancels the pending destination. Missing editors produce an explicit notice rather than a silent success or an automatic application.

Editors after CSV review are navigable only after initial CSV processing completes. Their source/ontology/model prerequisites remain unchanged. **Open dataset** opens the existing per-dataset saved-work overview, where an exact saved copy can be rescued as JSON independently of current source availability. Navigation does not pin or restore a historical checkpoint version: the target editor reads its current server copy and requires explicit confirmation.

No new API, core contract, storage record, npm script, dependency or publication gate is introduced. The original per-dataset [saved-work overview](workbench-resumption-overview.md) and [checkpoint protocol](server-workbench-drafts.md) remain authoritative for restoration, conflict handling and exact-version downloads.
