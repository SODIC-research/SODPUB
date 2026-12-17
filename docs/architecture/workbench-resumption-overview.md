# Find and resume saved work

Introduced in the local 1.144.2 source and retained in 1.145.0. The Unreleased working tree additionally offers [saved-work discovery across datasets](cross-dataset-workbench-resumption.md) and a [shared cross-dataset workflow overview](cross-dataset-workflow-overview.md) through the existing observation endpoints. This connects the [nine workbench checkpoint forms](modeling-workbench-drafts.md) to explicit entry points; it does not introduce autosave, model acceptance or publication approval. Broader semantic-form, account, concurrency and interruption/recovery verification remains separate from the targeted navigation checks.

## Workbench entry point

Open **Find saved work / Gesicherte Arbeit wiederfinden** near the top of the selected dataset's workbench. The summary counts saved copies and unreadable entries. Expand it to inspect all nine kinds, observation time and retained save/delete times. Scope is the authenticated personal account or the explicitly shared installation copy. Administrator access does not select another account's drafts.

| State | Meaning |
| --- | --- |
| Inputs saved | A structurally checked retained checkpoint exists. Its current source/target context has not been checked. It may contain work that was already applied or belongs to an older source. |
| Server copy removed | A retained deletion tombstone exists. It is not a previous-version archive. |
| No server copy | No checkpoint file was observed for this owner and kind. This does not describe unsaved browser inputs or tab-local recovery. |
| Storage unreadable | This file/directory could not be checked. The state remains unknown; it is not converted into an empty copy. Other readable kinds remain visible. |

**Open editor / Zum Editor** selects the correct workbench tab, opens that kind's server-draft section and scrolls to it. It does not load source options, copy fields, discard unsaved work, confirm a decision or invoke a mutation. Load the actual current options in that editor before explicitly restoring. Source/target checks and confirmation follow the existing [checkpoint protocol](server-workbench-drafts.md) and domain workflow. Editors beyond CSV review become navigable once initial CSV processing has completed; a retained JSON copy remains downloadable earlier too.

The existing editor components remain mounted across metadata-tab navigation; the CSV review input stays in the parent review state across mode changes. This navigation intentionally preserves current input. A server copy can be older than unsaved browser work. Saving a checkpoint does not clear the normal unsaved-input guard.

The overview reads automatically for a selected job/account and after connected evidence changes. Local checkpoint observations, saves and deletes notify it to reread metadata, including uncertain write responses. This notification carries only job URL and kind. It never writes or reconciles a mutation. Refresh explicitly to see another browser's changes; there is no polling or cross-client subscription. The separate cross-dataset browser view reads this same endpoint in bounded pages; there is no global server inventory. A failed refresh hides the previous summary instead of displaying its counts as current.

## Independent read-only observation

```text
GET /api/jobs/:jobId/drafts
```

Steward/admin access and owner derivation match the existing individual checkpoint routes. The response `sodpub-workbench-draft-inventory-1` contains exactly one entry per published kind, in kind order, and consistent saved/deleted/empty/unavailable counts. Entries contain only kind, state, saved version UUID, time and stored context hash. There are no unfinished values, notes, saving actor, other owners, paths or credentials in this summary.

The server reads at most nine fixed files and validates their existing checked envelopes and request intent. Each record retains the existing 2 MiB bound. Missing, malformed and unreadable states remain distinct. The browser bounds the complete metadata response to 64 KiB before fatal UTF-8/JSON decoding, then uses the shared structural guard and explicit job/owner matching.

No domain source files, ontology/model contexts or target jobs are read, and no metadata/source/target lock is acquired. The observation therefore does not wait behind a model calculation, archive copy or remote publication merely to list saved work. Files are observed independently; the nine entries are not a transactionally consistent multi-file snapshot. An inventory revision hashes the metadata excluding observation time. Its weak `ETag` is explicitly not the strong source/checkpoint comparison token required by `PUT`/`DELETE`.

Every item is source-context unchecked. The response states `sourceContext: not-checked`, `approval: not-granted` and `consistency: per-record-observations`; it cannot enable publication gates or authorize restoration. GET creates no owner directory, checkpoint, audit event or output file. No unavailable entry is silently repaired, cleaned up or deleted.

## Rescue a selected saved copy

```text
GET /api/jobs/:jobId/drafts/:kind/saved?version=<selected-version-UUID>
```

The **Saved copy as JSON / Gesicherte Kopie als JSON** action reads exactly the selected version with the same authenticated owner. It rechecks the retained envelope without reading current domain/target context or acquiring its computation lock. A missing/deleted copy returns 404; a replaced saved version returns 409. It never substitutes a newer copy, restores data, writes a record or retries a download automatically. The overview rereads metadata after a version conflict, then requires another explicit selection.

The version check pins the copy at the time it is read, not the current storage pointer for the duration of a download. A later concurrent save can proceed while those already-read selected bytes are transferred. The file still carries its original context/time and never claims to remain the current server copy.

Successful responses use the existing portable `sodpub-workbench-draft-download-1` file format, carrying the original saved context and time. They expose the selected version, exact UTF-8 byte length and SHA-256 in headers, with `no-store` and `Vary: Authorization`. The browser streams no more than the advertised length or the existing 8 MiB download bound, checks exact length, SHA-256, fatal UTF-8/JSON, the structural payload and job/kind/context/save-time binding before creating a file. A timeout, malformed header, changed version, unknown account scope or invalid body produces no downloadable success.

This export remains available when source context is busy, stale or missing, provided the job directory and selected record are readable and authorized. The copy's stored context is preserved. Restoring it later still needs the exact compatible current source and a fresh authorized observation in the individual editor. It does not migrate data between jobs, create a backup guarantee or prove the selected input was ever applied.

Requests are bounded and cancelled on job/account/credential/role scope changes; a scope check also precedes creating the download. Older observations are not rendered as current in a new scope. No token or draft value is placed into the metadata overview or local change event. The read-only download does not block navigation; cancellation discards the result when its scope leaves the page.

## Compatibility and limits

Existing nine kinds, checkpoint files, latest-request identity, quotas, tombstones and download envelopes remain unchanged. These are additive GET endpoints and UI controls. Deploy core/API/frontend together; an older API cannot provide the new observation/download routes. No prior checkpoint, user job or operation history is migrated.

Version history, field merging, distributed coediting, server autosave, job/tenant isolation, external backups and multi-API ownership remain separate work. This overview supplies no source-current, empirical or publication-success claim. See the [implementation and verification record](../research/workbench-resumption-implementation-2026-10-20.md).
