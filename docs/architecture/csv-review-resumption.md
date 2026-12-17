# Retained CSV review discovery and private journal export

Status: **Unreleased implementation; functional/API/browser/storage/recovery/large-file/Node/Docker behavior unverified.** Builds and type checks do not establish runtime acceptance. This extends [paged review workspaces](paged-csv-review.md) and [central saved-work resumption](workbench-resumption-overview.md).

## Connected workflow

Open the global saved-work area or **Saved CSV reviews** inside the paged editor. The new server list discovers original workspace intents even when browser storage is empty or another browser is used. It is independent of the job catalog and the older nine-form checkpoint inventory; failure to read complete job labels does not hide the new list. It shows workspace/job identifiers, creation time and original proposal total, without inventing a current saved-choice count, job title, source currency or submission outcome.

Select **Reopen review** to deliberately retain a browser pointer to that original workspace and select its actual current job. Existing dirty-input guards apply. Opening the same selected job also requires the dirty guard. No decisions are imported, merged, accepted or submitted by discovery/navigation. The paged editor separately reads its source, current journal and any exact local pending request. An inaccessible/stale/damaged selection remains a visible failure.

The global path selects the paged mode and focuses the review area. The selected-job list filters by the exact job ID. Original classic local/server drafts remain explicitly accessible in classic mode. Local page recovery is still separate, and only confirmed server page saves belong to the retained journal. Navigating with an unresolved request never cancels it or resends it. Local workspace history remains bounded to twenty pointers; discovery does not overwrite older pointers to create capacity.

## Original owner and complete discovery bounds

`GET /api/review-workspaces` accepts `offset`, `limit` (1–50; default 20), optional `jobId` and optional `revision`. Each observation performs a complete bounded scan of the private workspace namespace, up to the existing 1,000-workspace installation limit. It reads and structurally checks original intent bytes, original source/proposal proofs and request/source identity before returning the current principal's entries. An intact different principal's entry is omitted and is not counted. Installation-shared and personal ownership remain distinct; admins do not implicitly inherit another account's private journal.

Stable creation-time/ID order, the current account, job filter and all selected original intent proofs bind the catalog revision. Offset continuation requires that exact revision; a changed list returns 409 and requires an explicit first-page reload. New journal records do not change this header-only index. Responses are bounded to 1 MiB, private/no-store and checked again in the browser against actual account/filter/page/revision.

An unattributable/torn/unsupported namespace prefix sets a generic `unassigned` flag without exposing its name, actor or contents. This flag cannot identify its original owner or prove that the current account has no missing work. An unsafe/unreadable/over-capacity store or expired cooperative deadline returns unavailable, not an empty successful list. Normal creation and discovery share the namespace lock; all reads share the existing two-active-review-operation limit and 120-second cooperative server deadline. There is no cleanup, owner reassignment or automatic repair.

## Complete source/head-bound private export

`GET /api/jobs/:jobId/review-workspaces/:workspaceId/observation` reads the current bound workspace/admission observation without serializing a proposal page. This allows a complete private export independently of the size of any individual displayed source cell. It is still a source-bound observation and can fail on missing/damaged source or ledger/control evidence.

`GET /api/jobs/:jobId/review-workspaces/:workspaceId/snapshot?sourceRevision=…&revision=…` requires the exact source and current journal head. Under the workspace lock it performs a fresh full original journal replay, checks current retained compilation/dispatch observations, retains complete original UTF-8 intent/change/control text and file proofs, reads every collected file again, and repeats full journal/admission inspection before producing the response. Cached prefix trust is insufficient for this export.

The JSON schema is `sodpub-csv-review-snapshot-1`. `context` identifies the original CSV/proposal bytes and current source observation. `workspace` is the separately observed draft/admission summary. `files` includes `intent.json`, every original `changes/00000001.json` onward in order, and every present `submission.json`, `dispatch-start.json` and `dispatch-result.json`. Each file carries its exact original text, original UTF-8 byte length and SHA-256. Encoding `content` as UTF-8 reproduces those original bytes, including original whitespace/newlines and any byte-order mark; do not normalize it. Preserve the delivered snapshot bytes and the returned whole-file SHA-256 separately.

The complete encoded snapshot is limited to **256 MiB**, including escaping and metadata. The producer counts escaping before serializing large content and never returns a truncated prefix. The existing 128-MiB journal/submission and other source/record limits remain independent: some combinations can exceed the snapshot limit and are refused. Browser download reads the declared complete length within the same bound, checks exact job/workspace/source/head/schema headers and computes the whole received byte hash before saving. CORS explicitly exposes these proof headers for the normal separate frontend/API origins. This is an explicit full export with a larger memory budget, not the normal page reader. Resource and maximum-size acceptance are unmeasured.

## Preservation and interpretation

The later [offline journal inspector](csv-review-journal-inspection.md) consumes this exact snapshot with a separately retained external hash and actual original CSV/proposal files. It reconstructs the complete saved decision chain outside the API; it does not import or restore the journal and does not establish current execution success. Its new runtime behavior remains unverified.

Export is private and deliberate: raw intent/change/compiled controls can contain original verified personal identifiers, credential identifiers, custom cell values and rationales. The UI explains this before download. They are not public package metadata. A hash establishes byte equality, not independent authenticity, identity verification or a signature.

This snapshot preserves the **workspace journal**, not the full installation or a self-contained scientific replay environment. It does not contain the actual original CSV/proposal files, the separate executor sealed receipt/queue/state, software, configuration or external portal state. Preserve the actual source/job output and [stopped API data snapshots](api-data-snapshots.md) as well; scientific replay uses its [separate original evidence](reviewed-csv-replay.md). Original dispatch/result observations remain historical and do not establish current processing success.

There is no snapshot import, automatic submission, recovery takeover, rollback or repair. A torn/invalid prefix is refused as a valid export and stays on disk for separate full-data preservation and inspection. Interrupted downloads do not alter the server journal. The workspaces' original installation scope, capacities, ownership, suffix working-cache limitations and final submission gates remain in force.
