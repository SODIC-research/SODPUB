# Retained instance RDF operations

Implemented under **1.144.2 / Unreleased**. Functional, browser, concurrency, filesystem and interruption/recovery checks remain deferred. This adds a sixth kind to the existing [post-processing queue](local-post-processing.md), using the existing [RDF generator](instance-rdf-export.md), semantic revisions and export history. It does not change the modeling language or create a new software release.

A subsequent [queued composition increment](../architecture/queued-composed-rdf.md) adds the seventh queue kind without changing these original snapshot/single-source contracts. The initial implementation/verification scope below remains historical.

## Workbench flow

1. Complete CSV review and confirm the source model and the literal, relationship or child mappings to export. Referenced local datasets must have their current reviewed models and relationship evidence.
2. Load the RDF preview. Inspect scope, excluded columns, values, references, graph findings and the selected optional graph rules.
3. Supply actor and rationale, explicitly confirm and request the export. The browser obtains a matching operation preview and retains its exact normalized request in account-scoped tab session storage before submitting it.
4. HTTP 202 means accepted; HTTP 200 reconciles an existing request. Neither means the export is finished. Once acceptance is confirmed, the browser can leave while the API remains running.
5. Inspect Background operations for validation, write, commit and verification observations. The unified workflow and global operations dashboard show the same retained outcome. Load export history to inspect original producers and current/stale/unassessed/damaged status.
6. Use a checked current download. Rebuild the working package after a new export to include its Turtle and evidence. RDF generation does not approve the dataset or transfer it to CKAN/piveau.

Rationale, manual actor and all selected graph switches/bounds participate in the unsaved-input guard. Temporary disabling or observation refresh invalidates preview/confirmation without discarding these draft choices. Explicit discard resets them; accepted submission clears them. These editor drafts are not server checkpoints. An unconfirmed submission retains a separate exact request copy for explicit reconciliation through Background operations; clearing that browser copy does not cancel server work.

## Accepted input and execution

`GET /api/jobs/:jobId/operations/preview?kind=instance-rdf-export` uses the same bounded complete output inventory, profile lock, running API/core implementation fingerprint and reviewer policy as other kinds. The additional `rdf` binding contains:

- `revision`: exact semantic preview revision binding current source models, accepted mappings/reviews, referenced target evidence and selected graph policy;
- `turtleSha256`: checksum of the previewed output;
- `targetJobIds`: sorted distinct lowercase UUID v4 identifiers, excluding the source, at most 1,000;
- optional `graphPolicy`: canonical existing joint acyclicity, connectivity, incoming-source maximum, outgoing-target maximum and primary outgoing-link coverage rules.

Pass the optional graph policy as one URI-encoded JSON query string, at most 1,024 characters. Submission requires `rdfRevision` plus the same normalized policy, along with the ordinary operation UUID, whole-input revision, actor, rationale and confirmation. Missing/changed semantic revision or input yields a conflict. Unknown policy keys, malformed values and policies on other kinds are refused. Policy failure remains visible in the RDF preview and produces a not-ready operation observation.

Preview and execution enter `withTargetRelationLocks` at the outer boundary. It discovers the source's target review set, takes source and target locks in global order and rechecks review revision and completed target availability. The queue never takes a source-only lock before acquiring this set. Already-locked RDF entry points permit complete input reobservation and execution under the same cooperating locks, without nested reacquisition. A changed target set, snapshot or source binding rejects stale intent before generation; locks span validation, writing and final verification.

This is still one serial API queue, with at most one pending operation per source job and the existing retention limits. Preview still computes the semantic output synchronously within its HTTP request, and actual generation still consumes the API process's CPU/memory. No worker thread, distributed lock, full eight-task BPMN dispatch or broker retry is added.

## Referenced datasets and observation

Per-job operation pages add `dependencies` for foreign queued/running RDF operations that recorded this job as a target. The coordinator derives them from the entire retained store, independently of history filters, cursors and page contents. Own-job items and queue/inspection counters retain their existing scope; global scope returns an empty dependency list.

The target workbench polls while these dependencies remain pending, explains the source and operation IDs and temporarily disables conflicting edits. When they clear, connected observations refresh. The workflow fast path returns unknown downstream gates and `referenced-rdf-operation-pending` with operations navigation, without waiting behind the target lock. Own pending RDF work uses the existing metadata activity stage and RDF navigation; no eighth stage or new portal prerequisite is introduced.

Dependencies record pending intent. They are not leases or permanent reservations before execution. Other authorized API clients may still edit a target before the queued export runs; final source/target validation then rejects the obsolete request. Idle browser observations require refresh to discover another client's new work. Single-owner cooperating locks do not fence external filesystem writers.

## Commit, reuse and interruption

Progress checkpoints include `checking-input`, `effects-starting`, `rdf-validating-models`, `rdf-writing-export`, `rdf-committing-export` and `rdf-verifying-export`, followed by completion or failure. Existing retained semantic revisions are read and verified before reuse. A reused revision is not written again, and its original producer/timestamp/evidence remain intact. New queued export evidence optionally retains the operation ID, original rationale and server-derived verified actor; absence of that optional field remains valid for earlier direct exports.

The compact result records semantic revision, Turtle/evidence checksums, byte/triple counts, `alreadyExported` and the RDF event's `auditRecorded`. The parent operation's audit flag separately describes completion-event delivery. New files still use the existing temporary-directory and rename approach, 16 MiB Turtle bound, 2 MiB serialized evidence bound and 20 retained semantic revisions. The queue retains no Turtle/sample/CSV cells in its journal and keeps the 128 KiB record bound.

Export directory commit, journal updates and retained audit are separate commits. A crash can leave a complete export without operation completion, or temporary files with no complete export. Startup marks pending journal records interrupted and never runs them automatically. Inspect export history and files, document interruption inspection separately, then explicitly choose a fresh current-state retry if appropriate. The server requires a retry to retain the original graph rules and use a new operation ID/current snapshot; choose a separate new preview/operation to intentionally change rules. A retry may reuse an existing valid semantic revision. Same-ID request reconciliation observes the old operation without rerunning generation or changing its phase. No automatic rollback, temporary-directory deletion on restart or transactional domain recovery is added.

## Checked current downloads

The existing download endpoint still prepares the current source/target context under ordered locks, rechecks retained graph rules and refuses obsolete or damaged exports. It now exposes `X-SODPUB-RDF-Revision`, `X-SODPUB-RDF-SHA256` and exact `Content-Length` through CORS. The browser requires the requested revision, a bounded declared length and the expected retained checksum/length when available, reads the stream within 16 MiB, checks exact received length and computes SHA-256 before saving. History and completed-operation downloads use this shared path.

Historical completion is not current integrity. A later source/target change can block download even when a prior operation succeeded. These hashes detect inconsistent bytes; they are not signatures, external attestations or a transaction with future source changes.

## Compatibility and deferred verification

The original synchronous `POST /instance-rdf/export` remains available and returns only its original `revision` and `alreadyExported` keys. It shares the generator and current validation, without acquiring queue reconciliation semantics. Existing generator versions, semantic revisions and prior receipt formats are preserved. The five older operation kinds omit the new RDF binding, preserving their input-hash serialization.

Upgrade core, API and frontend together. Earlier journal readers do not understand the new kind and can block on it; do not downgrade a data directory containing queued RDF records without deliberate inspection. No package/dependency/license/version or release archive was changed.

Compilation and static contract review are recorded in the [implementation record](../research/queued-rdf-implementation-2026-10-20.md). Actual successful RDF bytes, browser usability, cross-dataset races, retention failure and crash recovery require the deferred functional verification.
