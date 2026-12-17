# Retained local RDF compositions

**Later Unreleased extension:** [multi-anchor collections](rdf-multi-anchor-collections.md) and their separate [retained collection lifecycle](retained-rdf-collections.md) now preserve original packages and curator receipts independently of anchor job directories. The individual snapshots described here remain unchanged.

**Current extension (Unreleased):** [Closed local RDF composition](closed-rdf-composition.md) expands explicit selections to twelve datasets and adds optional enforced local target inclusion. Earlier verification notes below describe the original increment.

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

Implemented in **1.144.2 / Unreleased** source on 2026-10-21. Functional, browser, RDF, filesystem, concurrency and recovery verification remains deferred. This extends [explicit composition](composed-rdf.md) with separate local historical snapshots. The workbench now uses [queued composition retention](queued-composed-rdf.md); the storage and historical-read contracts described here remain independent of queue state. Retention does not publish to a portal, alter working ZIPs or approve a dataset.

## Workbench workflow

The workbench now uses [queued retention](queued-composed-rdf.md), the seventh shared post-processing kind. The original synchronous retention API below remains available with its earlier contract.

1. Select two to twelve completed reviewed local datasets and inspect the ordinary composition preview. Subject ownership must be unambiguous, and any explicitly selected joint rules must pass.
2. In **Queue local snapshot retention / Aufbewahrung im Hintergrund beauftragen**, enter actor/rationale and confirm the displayed selection/rules. Personal authentication binds the actor on the server; local/shared mode retains an asserted name without claiming personal authentication.
3. The browser obtains a matching operation preview, retains its exact normalized request in account-scoped tab session storage and submits the operation. Acceptance is not snapshot completion. Inspect Background operations for progress and unknown acceptance; explicitly reconcile a saved request instead of automatically repeating it.
4. Execution revalidates sources, direct targets and complete operation input under ordered locks before commit/reuse. A completed result identifies the original producer/time/receipt. Reuse preserves these fields; it never reattributes the original snapshot to the new requester.
5. Load **Retained RDF compositions / Aufbewahrte RDF-Zusammenstellungen**. Each complete revision undergoes receipt, observation and full N-Quads byte/hash checks. Damaged/unreadable revisions have no download; incomplete attempts remain separately visible. Unknown store failures are errors rather than an empty history.
6. Download the original N-Quads, inspection observation or provenance receipt from history or a completed operation. Each request pins the selected receipt hash, rechecks all three retained files and returns explicit historical-source status. The browser checks scope, revision, receipt hash, per-file checksum, exact bounded length and JSON structure before saving.

The complete history is read on explicit request. It is bounded to 20 committed revisions and partial attempts combined and never silently truncated. No source/target model, import or mutable work-output file is required for history or historical download. The original anchor job directory must still exist; retaining a composition does not make it an independent backup of that directory.

The legacy synchronous POST revalidates a new snapshot under the same selected/direct-target locks but can reconcile an existing exact historical revision without today's sources. A new queued execution always rechecks current source and whole-operation bindings before reuse. Same-operation-ID reconciliation reads the original operation without running it. Browser cancellation/timeout does not cancel already-sent server work.

## Historical integrity and current source validity

Every retained entry reports `sourceStatus: historical-not-revalidated`. Verified means the retained bytes and provenance receipt agree during that read. It does not mean today's CSV, accepted model, target relationships, identity policy or software environment still match. A later source change, unavailable target or removed import does not regenerate or relabel the original files. Use the separate live composition preview to assess the current source context.

The receipt embeds the exact original `sodpub-composed-rdf-preview-1` observation, including its original read-only `retention: not-stored` limitation. That field describes the original inspection method. The enclosing `sodpub-composed-rdf-receipt-1` has separate append-only retention semantics. No old preview, generator, review or export revision is rewritten to claim that retention existed earlier.

The receipt retains original actor/rationale, optional server-derived verified identity, creation time, exact selection/dependency set, component model/evidence revisions, Turtle checksums, joint rules and diagnostics, N-Quads checksum/length and observation checksum/length. Its canonical JSON bytes have a separate SHA-256 pinned by history. This is provenance and local integrity evidence, not a digital signature, external timestamp, current approval or a full reproducibility archive containing source CSVs, ontologies and the executable environment.

## Storage and commit

Snapshots live outside mutable working output:

```text
<DATA_DIR>/<anchor-job>/rdf-compositions/<composition-revision>/
  instances.nq
  observation.json
  receipt.json
```

`receipt.json` on disk is a checked `sodpub-composed-rdf-store-1` envelope containing the original receipt and the hash of its canonical JSON. The receipt download returns those canonical receipt bytes, not the storage envelope. The observation file is the canonical original preview JSON. No CSV values beyond the already bounded RDF preview sample are added to the receipt. The actual N-Quads naturally contain selected modeled values.

New snapshots use a unique `.partial-<UUID>` directory under the same store. Files are created exclusively, bounded, flushed, closed and fully verified before directory rename commits the revision; the committed snapshot is verified again. The selected/source/direct-target locks span preparation through commit verification. Ordinary history/download reads use only the anchor lock and never reacquire target/model locks. No source-only lock is held while acquiring the larger ordered lock set.

All readers reject redirected stores/snapshot directories, unsafe or unexpected snapshot contents, malformed envelopes, bad preview/revision bindings, oversized files and inconsistent checksums/lengths. Downloads check the entire snapshot even when only one of the three files is requested. Application writes never replace a committed revision. Single-API cooperating locks and filesystem checks do not fence external writers or guarantee power-loss durability of directory metadata on every filesystem.

No automatic cleanup, interrupted-attempt continuation, damaged-revision replacement, eviction or restart replay is implemented. Partial attempts consume capacity and remain visible, even when all three files were written before interruption. A fresh explicit attempt may be made if capacity remains; it does not adopt an earlier partial directory. A damaged committed revision blocks same-revision reuse instead of silently replacing historical evidence. Store names outside recognized revision/partial formats fail the whole observation; damaged recognized revisions are reported individually.

## Ambiguous responses, reuse and audit

The exact composition revision is the idempotency key within one anchor store. Existing-snapshot lookup verifies the complete retained evidence and the requested selection/policy before returning reuse; today's source files are not needed for this path. A network failure after commit can therefore be inspected through history without reconstructing or publishing anything. The workbench keeps raw choices, actor and rationale when queue acceptance is unconfirmed and directs the user to Background operations for explicit request reconciliation. After interrupted/failed execution, inspect retained history before a fresh retry. It never retries automatically.

For a newly committed snapshot, the route separately attempts `composed_rdf.retained` audit delivery. `auditRecorded: false` does not undo files and must not trigger repeated generation. On reuse `auditRecorded: null` means no new event was attempted; it does not assert the original event's delivery. Audit and files have no shared transaction. A crash can leave a verified committed snapshot with no audit event or confirmed HTTP response.

Actor/rationale, retention confirmation, selection edits and pending history/download requests participate in existing leave/job/account guards. Confirmation resets on scope, actor/rationale or temporary-disabling changes. Loaded histories and feedback are keyed to job/account/credentials/roles and refresh context, hiding old observations immediately on scope change. Byte reads and hashing check the captured scope before any file is saved. Checked queue acceptance clears retention form inputs and invalidates loaded history; it does not silently fetch a replacement history or claim snapshot completion.

## API and bounds

All five endpoints require data-steward/admin access, `Cache-Control: no-store` and `Vary: Authorization`.

```text
POST /api/jobs/:jobId/composed-rdf/exports
  { jobIds: [...], policy?: {...}, revision: <exact preview revision>,
    actor: <asserted or server-bound>, rationale: <nonempty>, confirmed: true }

GET /api/jobs/:jobId/composed-rdf/exports

GET /api/jobs/:jobId/composed-rdf/exports/:revision/download?receiptSha256=<exact history hash>
GET /api/jobs/:jobId/composed-rdf/exports/:revision/observation?receiptSha256=<exact history hash>
GET /api/jobs/:jobId/composed-rdf/exports/:revision/receipt?receiptSha256=<exact history hash>
GET /api/jobs/:jobId/composed-rdf/exports/:revision/bundle?receiptSha256=<exact history hash>
```

The POST returns `sodpub-composed-rdf-retained-1` with a checked compact entry, `alreadyRetained` and separate audit status. History returns `sodpub-composed-rdf-history-1`, individual verified/damaged revisions and partial-attempt UUIDs. `revision` and the required `receiptSha256` are lowercase SHA-256 values. Changed pinned receipts conflict; missing snapshots are not regenerated.

All three historical file downloads expose exact `Content-Length`, `X-SODPUB-Composition-Revision`, `X-SODPUB-Composition-SHA256`, `X-SODPUB-Composition-Receipt-SHA256` and `X-SODPUB-Composition-Source-Status: historical-not-revalidated` through CORS. JSON responses retain their respective receipt/preview formats. MIME type, hashes and length must match the selected history entry before browser saving.

| Bound | Limit |
| --- | --- |
| All committed revisions plus incomplete attempts per anchor | 20; no automatic eviction |
| Complete retained N-Quads | 16 MiB per revision |
| Original observation | 256 KiB per revision |
| Serialized receipt storage envelope / receipt download | 512 KiB per revision |
| Complete history JSON | 256 KiB |
| Actor / rationale | 200 / 2,000 characters, nonempty after trimming |
| Browser read waits | 180 seconds; abort does not cancel server mutation |

Existing selected-dataset, source/direct-dependency, statement and complete-input bounds remain in force. The retained store is separate from `sodpub-output`, the mutable ZIP and versioned dataset archives. The six older operation bindings, package/approval gates and original single-source RDF exports remain compatible; workbench retention now adds the seventh kind.

Queued execution, multi-anchor packaging and retained collection lifecycle are implemented separately. Remaining work includes composition portal policy, target scopes beyond twelve datasets, complete source/environment archives and broader functional/recovery verification. See the [implementation record](../research/composed-rdf-retention-implementation-2026-10-21.md) for the original increment and the linked follow-ups for their own verification scope.


A portable single-composition ZIP with original receipts, checked browser downloads, local browser inspection and a read-only offline CLI is now implemented separately, with functional verification deferred. It does not include source files or the executable environment and grants no portal approval. See [package format and limits](composed-rdf-bundles.md).
