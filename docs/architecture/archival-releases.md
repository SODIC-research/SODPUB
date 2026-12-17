# Versioned local evidence archives

SODPUB now implements separate, versioned **dataset evidence archives** after metadata and role review. These are local source changes under **Unreleased / 1.144.2**, not a new software release. Functional, browser, concurrency, recovery, filesystem and real-portal checks remain deferred at the maintainer's request.

New workbench creation uses [retained queued archival operations](queued-archival-operations.md). The existing direct API retains its original contract and adds `reconcileOnly=true` for explicit verification/finalization of an existing attempt without new copy/ZIP creation. Common operation-request replay is separate from archive-attempt reconciliation; neither automatically reruns interrupted work. Earlier source verification predates this queue extension.

A separate [independent archived-case handoff](archive-case-handoff.md) now preserves exact original receipt/report bytes alongside the selected original ZIP, with trusted-Node complete entry/content inspection and optional new private-copy preparation. It is a source implementation with runtime verification deferred, not an installation restore or automatic replay.

## Working files and retained versions

The working `sodpub-output` directory and its adjacent ZIP remain editable through the existing workflows. An archival release captures all regular files in that directory, validates the captured copy, builds a separate ZIP and retains a checksum-bound receipt. Later edits or rebuilding the working ZIP do not update the saved version.

```text
data/<jobId>/
  sodpub-output/                         current working files
  sodpub-output.zip                      replaceable working ZIP
  archival-releases/
    .pending-<releaseId>/                unpublished attempt
    <releaseId>-<receiptSha256>/         committed version
      release.json                      exact receipt bytes
      validation.json                   assessment of the captured directory
      sodpub-output/                    captured regular files
      sodpub-output.zip                 ZIP rebuilt from those files
```

The archive store sits outside the working directory, so subsequent package refreshes do not recursively include previous archives. Source files are retained unchanged, including original CSV data and any private review/provenance content already in the package. Permissions and access to the data directory remain an operator responsibility; archival retention is not redaction.

The receipt contains the source candidate revision, current metadata/role/dictionary bindings, sorted path/size/SHA-256 entries for every regular file, inventory hash, ZIP size/hash, validation-report size/hash, actor, rationale and creation time. Personal mode adds the server-authenticated account observation; local/shared-mode actor names remain assertions. A committed directory includes the SHA-256 of the **exact receipt JSON bytes** in its name. No replaceable index is required to discover committed versions.

## Preparing an archive in the workbench

1. Finish CSV review and processing.
2. Save and successfully validate current publication metadata with the official profile.
3. Record all required current role approvals through the publication workflow. Their existing risk-dependent privacy policy remains unchanged.
4. Open **Datenwörterbuch prüfen / Review data dictionary**. Describe the columns, documented datatype and optional unit/vocabulary/note; confirm each column review and save it with actor and rationale. There is no bulk review approval. The descriptions are documentation and do not transform CSV values or mapper literal datatypes.
5. Rebuild the working evidence package after all edits and decisions.
6. Open **Versionierte Archivpakete / Versioned evidence archives** and explicitly check the current state. The API reads current gates, hashes every source file and performs fresh directory integrity validation. A saved `valid=true` flag alone is insufficient.
7. Enter actor/rationale and confirm that exact preview. The workbench queues a retained archive operation; acceptance is not completion. A changed source candidate is rejected before copying. Inspect progress and result under Background operations.
8. Inspect history, verify the saved version and download its checked receipt or ZIP. The browser also compares ZIP and receipt headers to the chosen history entry and checks the received ZIP SHA-256 before creating the download.

The main workbench's dirty-state and busy-state handling includes dictionary and archive forms. Pending dictionary edits block unrelated mutation actions. Pending archive submission prevents switching jobs through the existing busy-state mechanism; accepted server work continues after navigation while the API remains running. The archive view can compare a version to the explicitly checked working candidate; this is an observation at the displayed time, not continuous monitoring of other clients.

Dictionary observations are derived from the actual draft, rather than trusting the saved approval flag. The editor always supplies a draft SHA-256 and exact column name/position. Concurrent dictionary changes return 409 before writing. Old API callers may omit the new revision for compatibility; that does not provide the editor's concurrency protection. A descriptive change without an explicit new review clears the affected column's reviewed state. Whitespace-only descriptions/datatypes are incomplete.

## Commit and interruption behavior

```mermaid
flowchart LR
  W[Working files and current approvals] --> P[Checked candidate revision]
  P --> Q[Retained archive operation]
  Q --> C[Copy into unpublished attempt]
  C --> V[Validate copy and build ZIP]
  V --> R[Write complete receipt]
  R --> A[Rename directory to committed version]
  A --> D[Verify retained files and ZIP before download]
  W --> N[Later edits produce another candidate]
```

Creation takes the existing per-job metadata lock and checks the submitted candidate revision before creating the attempt. Cooperating API writers cannot change the job in that interval. Source and retained inventories are compared; the source inventory and current approval binding are rechecked before the receipt is finalized. A fresh assessment is also performed on the copied directory. The existing ZIP generator builds from that retained copy; the current working ZIP is not copied or assumed current.

Only one directory rename makes a complete version discoverable as committed. Published versions are never overwritten or deleted by these endpoints. Request IDs are caller-generated lowercase UUID v4 values and are also the release IDs:

- Repeating the exact ID, source revision, actor and rationale returns the existing checked version rather than making a second one, even if the working files have subsequently changed.
- Reusing an ID with a different intent returns 409.
- If a complete pending receipt exists, an explicit repeat of the original request verifies all retained files/report/ZIP and completes its rename. It does not copy a new working state over the old request.
- An incomplete copy has no valid commit receipt. It remains unpublished and visible in history; it is not served as a finished archive or automatically overwritten/deleted. Inspect it before explicitly preparing another request ID. Unfinished copies count towards storage limits.

The browser records the pending request ID and exact noncredential request body in local storage **before** sending. It does not automatically retry after timeout/reload. The user can reconcile that exact intent or explicitly prepare another attempt after inspecting history. The stored browser request includes the entered name/rationale, but no bearer token or CSV cells. Resetting that browser request does not remove server-side copies.

Audit recording follows the separate archive commit. Creation responses expose `auditRecorded`; if audit retention fails, the already committed archive is still returned and its own receipt remains authoritative for this local archive operation. Reconciliation observations use a different audit event from initial creation. This is not a cross-store transaction or an independent audit attestation.

## Reads and downloads

| Endpoint | Behavior |
| --- | --- |
| `GET /api/jobs/:jobId/releases` | Receipt-checked history, unfinished attempts, known receipt issues and logical retained-byte usage. Does not rehash every archived file. |
| `GET /api/jobs/:jobId/releases/preview` | Read-only current gate, all-source-file hashes, fresh directory assessment and retention checks. |
| `POST /api/jobs/:jobId/releases` | Confirmed candidate creation or exact request reconciliation; requires `releaseId`, `revision`, `actor`, `rationale`, `confirmed=true`. Returns 201 for a new commit or 200 for a reused/recovered version. |
| `GET /api/jobs/:jobId/releases/:releaseId` | Recheck receipt hash/schema, full retained file inventory, report hash and exact ZIP byte checksum; return the receipt and check observation. |
| `GET /api/jobs/:jobId/releases/:releaseId/download` | Recheck retained files/report, hash an opened ZIP handle, then stream that same handle with `X-SODPUB-Archive-SHA256` and `X-SODPUB-Receipt-SHA256`. |

With optional user authentication enabled, reads require at least auditor and creation requires data steward/admin. Optional [personal account mode](personal-reviewer-identities.md) binds creation to a server-authenticated account and retains `verifiedActor` with identity semantics `authenticated-principal`; local/shared modes retain `asserted-actor` semantics. Older receipts keep their original meaning. Reconciliation compares the stable principal actor, so key rotation does not change the account but another account cannot impersonate it through an input name. The data directory still has one API owner. Responses are `no-store`. Invalid IDs, unsafe paths, symlinks/junctions, nonregular files, ambiguous stored IDs or mismatched hashes fail closed. No response body is sent for a failed archive verification before download headers are prepared.

Known invalid/unreadable **receipts** in history block new creation. File/ZIP corruption may first be discovered by explicit detail/download verification, since ordinary history listing does not rehash every retained version. A full verification failure does not silently substitute the current working ZIP. Existing archives can be read independently of the working metadata's later readiness.

## Bounds and limits

Per job, the source implementation bounds attempts plus committed versions to 50, source files to 10,000, tree entries to 20,000, source path length to 512 characters and directory depth to 64. Source contents and the generated ZIP are each limited to 512 MiB; receipt/report JSON is limited to 8 MiB each. Logical retained contents are bounded to 4 GiB, including unpublished copies, with a conservative reservation before creation. Unknown/malformed store entries block creation. These are application byte/count limits, not a filesystem disk quota or a physical allocation guarantee.

Browser ZIP downloads are additionally bounded to 128 MiB so that local SHA-256 verification does not allocate unbounded memory. Larger versions remain downloadable through the authenticated API, where clients should verify the returned checksums. Empty directories, original filesystem timestamps and permissions are not the file inventory's identity; regular file paths and exact contents are. The ZIP is rebuilt and need not be byte-identical to a working ZIP or another independently built version.

ZIP checksum verification confirms the retained ZIP bytes, not an independent repeated extraction of every ZIP entry. The ZIP is generated by the existing archive implementation from the validated captured tree. ZIP decoding/corruption behavior, browser downloads and interruption cases still need the deferred functional checks.

## Legacy freeze and remaining work

`/release-freeze` remains compatible as an **intended freeze descriptor**. Current responses explicitly identify `storageSemantics=descriptor-only` and `retainedFiles=false`, including when reading older generated descriptors. Its `frozen` field must not be interpreted as stored immutable file bytes. Use `/releases` for the separate retained versions above.

Retention is application append-only. Local hashes and a checksum-bound directory name are not signatures, external identity attestations, WORM storage, deletion detection for whole removed versions, certified long-term archiving or remote portal publication. Personal mode authenticates the configured local account, trusting operator assignment and filesystem control. A party controlling the filesystem can replace the entire local store and hashes. External writers and multiple API owners do not share this in-process lock. Abrupt power-loss durability and filesystem behavior are not established by compilation or by the logical rename protocol.

Unfinished attempts are preserved for inspection; automated partial-stage cleanup and durable coordination of all post-completion operations remain separate work. External identity verification, distributed ownership, external anchors/signatures and retention policy enforcement beyond this bounded local store remain open. See the [original implementation record](../research/archival-releases-implementation-2026-10-19.md) and subsequent [personal identity implementation record](../research/personal-reviewer-identities-implementation-2026-10-19.md).
