# Server workbench drafts

Metadata checkpoints now carry an optional raw [language-variant form](multilingual-publication-metadata.md#draft-recovery-and-bounds). Preserve incomplete tags/texts without approval; restoring a checkpoint without the extension keeps current saved language data. Explicit empty language inputs still require an ordinary reviewed metadata save to clear retained variants. The metadata kind and existing revision/owner/size protocol remain unchanged.

The [central saved-work overview](workbench-resumption-overview.md) now lists all nine kinds and opens their editor directly. Its metadata observation and exact-version JSON rescue read no current domain/target context and take no computation lock. This makes retained copies discoverable and downloadable while normal processing/context is busy or missing, without asserting that input is current, restorable or approved. The existing source-bound restoration protocol below remains authoritative.

The API now enforces [exclusive data-directory ownership](api-data-ownership.md) before accessing its retained workflow state. A lost claim stops new domain handlers; clean shutdown drains pending writes before release. Crash-left ownership requires separate offline inspection/recovery. These lifecycle controls do not approve, erase or restore an editor draft automatically.

The workbench can explicitly retain unfinished **CSV review**, **publication metadata**, **curated column mapping**, **row models**, **child models**, **child relationships**, **direct literal mappings**, **same-dataset row relationships** and **cross-dataset relationship choices** on the API server. The [modeling extension](modeling-workbench-drafts.md) explains incomplete rules, source/ancestor/history binding and renewed individual review. Cross-dataset checkpoints bind only the source; live source/target options and a new assessment are required after restoration. This complements [tab-local recovery](editor-draft-recovery.md) and supports continuing in another browser against the same installation. It is implemented in the working tree under **1.144.2 / Unreleased**; functional, browser and recovery checks remain deferred.

## Workflow

Open **Server draft / Entwurf auf dem Server** in the corresponding editor. Opening or refreshing reads the saved copy and current source context; it never applies a decision. **Save unfinished inputs on server** stores the current fields, including undecided choices, empty rationale and incomplete metadata. There is no autosave to the server.

The server copy is separate from the editor's current inputs. Inspect its timestamp and, if needed, download either the saved copy or the current inputs as JSON. To restore, explicitly confirm replacement of the current editor inputs and select **Restore server draft into editor**. Restoration updates the editor and its tab-local recovery copy; existing metadata/mapping confirmation boxes are reset. Continue reviewing and use the normal, separately confirmed submission action to apply changes. The existing job, approval and publication checks still apply.

Restoration is allowed only for the exact source revision displayed by the editor, while the corresponding editing stage remains open. CSV review must still await review; metadata and curated mapping require completed initial processing. The curated mapper is unavailable while imported mappings are active. An outdated, closed-stage or currently unavailable context leaves the saved copy readable/downloadable but prevents restoration and saving against that context. Refresh the actual editor/dataset state before deciding what to retain. There is no automatic merge or partial restoration.

Removing the server copy requires confirmation. It retains a new empty tombstone on the server and leaves current editor inputs, tab-local copies and committed job decisions in place. Successful normal submission does not silently delete the server checkpoint: it can remain as a stale copy for inspection. Only the latest checkpoint or tombstone is retained, not a recoverable version history.

Writes participate in the workbench's pending-request guards for account/job switching. Saving a checkpoint does not clear the editor's unsaved-change state; the actual data change is still pending. Current-input rescue JSON can also be downloaded when editing is unavailable; unknown contexts remain non-restorable. Modeling forms retain the last known input context separately, without using it to authorize a save or restore. A failed or lost write response preserves inputs and requires explicit server-state inspection before another write or restore. The workbench never automatically repeats a mutation. Individual source-aware checkpoint reads begin when their editor section is opened; closing it or changing context aborts that read. The separate metadata-only overview reads on job selection and explicit/local refresh. An idle view does not poll for another client's edits; conflicts are checked on writes.

Restoration freshly rereads the server observation before replacing editor inputs. If either the saved checkpoint or its source context changed since the displayed copy, it shows the new observation and requires a new explicit decision. A later server change can still occur after that read; the normal submission endpoints retain their separate revision checks. The server-copy section remains available to inspect/download saved data even when the corresponding editor cannot load its current source.

Displayed checkpoint state is also bound to API/job/editor/credentials/account before rendering or download. A prior scope is not treated as the current account observation while a new read is pending.

## Identity and access

All three endpoints require data-steward or administrator when authentication is enabled. In [personal mode](personal-reviewer-identities.md), owner selection comes exclusively from the authenticated principal. A different browser using that same account can access the same checkpoint. Account rotation preserves the principal ID and therefore the draft scope. Other accounts, including administrators, cannot choose this owner through a URL or request payload. Personal records retain the saving/deleting request's structured `verifiedActor` observation, without the access key or its hash. The unfinished nested `actor` text is editor input, not independent identity evidence.

Local and shared-token modes use one explicitly labelled **shared installation copy** per job/editor. They do not establish personal ownership. Enabling personal mode does not import the shared copy into an account; switching back does not expose account copies through the shared endpoint. Filesystem operators can still read/edit stored files. This adds private draft routing under the existing account model, not general job ownership, tenant isolation or encryption. Existing authorized dataset access remains shared.

## API and conflict handling

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/jobs/:jobId/drafts/:kind` | Read latest copy or absence plus current source context. Creates no directories or records. |
| PUT | Same | Explicitly save `requestId`, `contextRevision`, `data` under a quoted `If-Match`. |
| DELETE | Same | Explicitly replace the copy with a tombstone using `requestId` and quoted `If-Match`. |

`kind` is `csv-review`, `metadata`, `mapping`, `row-model`, `child-model`, `child-relation`, `literal-mapping`, `row-relation` or `target-relation`. Responses include the opaque observation `revision`, quoted `ETag`, `Cache-Control: no-store` and `Vary: Authorization`. **The revision binds both stored checkpoint and current source context.** It is not a checksum of downloaded response bytes. A missing/malformed `If-Match` is HTTP 428; a changed checkpoint or source observation is 412. After a fresh observation, a mismatching/noneditable source context returns 409. Invalid structural data or current suggestion/column/term mismatch is 422; payload/storage limits are 413. Damaged or unreadable retained records fail closed with 503; unsafe filesystem paths are refused. No wildcard or unconditional overwrite is supported.

Each write uses a fresh lowercase UUID v4 request ID and version. Repeating the **latest** request ID with exactly the same canonical job/kind/owner/action/data/context intent returns that retained result without another write, even when its earlier `If-Match` no longer matches. Changed intent under that same ID is 409. Earlier IDs are not a permanent idempotency registry: after another write, the old comparison token is rejected. The workbench reconciles an uncertain response by inspecting the current checkpoint rather than retaining or automatically resending the failed request.

CSV context hashes the normalized suggestions JSON returned by the API. Metadata context hashes the actual publication metadata draft bytes. Mapping uses the existing revision over current CSV, CSVW, publication draft, saved review and method/catalog/datatype-policy versions. Actual eligibility is checked again under the cooperating job lock. Draft validation preserves unfinished fields and does not perform official metadata validation, accept mapping decisions, submit CSV review or grant publication approval.

## Storage and limits

Copies live in `<dataDir>/<jobId>/workbench-drafts/<principal-UUID|installation>/<kind>.json`, outside `sodpub-output`. They are excluded by location from working ZIPs, archival dataset copies, package input inventories and portal payloads. Saving a checkpoint does not mark the working ZIP stale. Back up or move the data volume deliberately if these private copies should survive a host migration. Explicit JSON downloads can separately restore compatible unfinished inputs; they do not create or migrate jobs.

The store retains a bounded schema/checksum-checked envelope and canonical request-intent hash. Writes use a unique temporary file, flush and same-directory replacement under the same per-job lock as cooperating metadata/mapping mutations. Reads revalidate the retained record and owner. These checks are mutable local integrity observations, not external signatures or tamper-proof retention. One API process owns the data directory; external filesystem changes, multiple API owners and power-loss guarantees remain outside this contract.

| Limit | Bound |
| --- | --- |
| Compact UTF-8 draft data | 1 MiB per save |
| Pretty-printed stored envelope | 2 MiB per record |
| Completed stored envelopes in one job | 16 MiB total, at most 128 owner directories and 1,024 file entries; only the nine fixed kind filenames allowed. The file-entry limit can bind before every owner has every kind; replacements remain possible within the byte limits. |
| CSV/mapping decisions | 20,000 entries, exact current suggestions/columns |
| Browser JSON rescue export/import | 8 MiB per file |

The job quota counts final file bytes and is not a filesystem reservation or a guarantee about temporary disk usage. Unknown files, links, unexpected owner entries, oversized records or crash-left temporary files block writes for inspection; nothing is automatically removed. A tombstone uses storage and does not release its owner slot. Replacing/removing a checkpoint is not forensic erasure of older disk blocks, external backups or downloaded JSON files. There is no retention/purge administration in this change.

Draft writes attempt a separate retained audit event containing kind, owner, version, request ID, record hash and optional authenticated account observation. Draft field values are omitted from that event. `auditRecorded=false` means the checkpoint committed but its separate audit observation could not be confirmed; an exact replay does not recreate that event. A write/response interruption can leave the result uncertain, so inspect before further editing. Domain output is never changed by draft storage itself.

## Portable draft files

**Resume from a JSON draft / JSON-Entwurf wiederaufnehmen** accepts the versioned `sodpub-workbench-draft-download-1` format produced by the saved/current download actions. File selection reads a bounded UTF-8 JSON document into memory and displays its filename and optional self-reported saved time. Selection alone changes no editor fields. Confirm replacement separately to restore the file into the editor and its tab-local recovery copy. The actual review/metadata/mapping submission remains a further action, and metadata/mapping confirmation boxes are reset.

The file must identify the exact same job UUID, editor kind and source revision as the current editor. A fresh authorized server observation must confirm that source is available and editable; the existing current suggestion/column/eligible-term checks also apply. A null/unknown, changed or different-job context is refused. A missing/deleted server checkpoint does not prevent compatible file restoration; an unavailable server/context does. Invalid encoding/schema, unknown extra envelope fields, unsupported versions, oversized files or mismatching fields leave inputs intact. Nothing silently reorders columns, imports a job or remaps a stale file to a new dataset.

Restoration performs a GET for context inspection only: it does not PUT a new server checkpoint, apply domain changes, run validation, publish or create audit evidence of approval. If desired, save the restored unfinished inputs as a separate explicit checkpoint. The 8 MiB file bound does not raise the server's 1 MiB payload limit. Restoring requires current steward/admin authorization, including when a file came from another account. The file deliberately contains no server owner/authentication record and is not an identity credential, authenticated receipt or independently signed history. Account identity for actual submission is derived anew from the current session. Exported CSV values, contact details and notes remain actual file contents that the operator can retain or share deliberately.

General coediting, field-level merging, older checkpoint history, server drafts for other administrative/upload forms, multi-API ownership and externally verified backups remain separate work. See the [initial implementation record](../research/server-workbench-drafts-implementation-2026-10-19.md) and [complete modeling-form extension](../research/mapping-workbench-drafts-implementation-2026-10-20.md).
