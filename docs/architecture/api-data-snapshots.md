# Offline API data snapshots and restoration

**7 November 2026, Unreleased:** [explicit capacity profiles](snapshot-capacity.md) now retain the original default version-1 limits while connecting an opt-in version-2 research path for up to 100,000 files / 32 GiB. Both preview and create require the same explicit capacity; inspection/restoration derives it from the checked manifest. Original safety/ownership/new-target rules below remain. New profile/runtime behavior and larger combined-installation support remain unverified/open.

The Unreleased [semantic RDF replay workflow](semantic-rdf-replay.md) now consumes a complete pinned snapshot/fresh restoration before first API startup. It holds ordinary ownership while using the same full restoration-verification body before/after read-only generation, then writes a separate new result capsule. It neither alters snapshot payloads nor replays queues/approvals. The new owned-verification entry point and replay/runtime behavior remain unexecuted; existing native commands below retain their interfaces.

Unreleased after finalized source version **1.145.0**. An offline operator tool now preserves the **entire selected API data directory** as a checked file-tree snapshot, and restores it only into a new data directory. This covers jobs, original/working files, private workbench checkpoints, execution and operation journals, local audit/monitoring data, dataset archives, retained RDF compositions and the installation-wide RDF collection library, wherever those files exist inside that root. It complements per-dataset archives and portable RDF packages with installation-level data continuity.

The tool never opens a portal, starts an API, merges a destination or changes scientific decisions. It adds no npm alias, dependency, web endpoint or queue kind. Use compiled code from this working tree:

```powershell
node services/api/dist/manageDataSnapshots.js --help
```

## Scope and preparation

Stop **all API and maintenance processes using the selected data directory**, including restart policies/watchers, before preview, create, restore or verify-restore. These commands require the explicit `--all-processes-stopped true` declaration and use the same exclusive [data ownership protocol](api-data-ownership.md). They refuse an existing owner or maintenance gate, including a claim left by an interrupted process. They never recover it automatically. Preview temporarily acquires/releases an owner claim; it does not alter data payloads.

For ordinary root `npm run dev`, the default data directory is `services/api/data`. Compose normally uses `/app/data` inside the API container. An explicit `SODPUB_DATA_DIR` takes precedence. Select the actual installation root. Existing source/output directories must be regular; symbolic links and hard-linked payload files are refused. A new output's parent directory must already exist. Output must be absent and outside the source tree, and must not contain the source tree either.

Snapshots contain **original data, private notes, historical operational records and potentially credentials** already stored within that directory. They are not redacted or encrypted. New directories/files use private modes where supported; Windows ACLs, ownership, original permissions/timestamps and filesystem metadata are not reproduced. Keep snapshots on storage appropriate for those contents.

No external configuration is discovered or collected separately. `.env`, account stores outside the selected root, source code/builds, dependencies, official profile caches outside it, external PostgreSQL/Neo4j/S3/Zeebe services, portal contents and running service state need their own preservation procedures. Files already inside the root are included even if they happen to contain configuration or keys. The manifest's configuration semantics mean **not collected separately**, not a promise that the root contains no secrets.

## Create and inspect

Create the parent backup directory once. Preview scans every supported directory/file, hashes exact bytes and reports an inventory `revision`:

```powershell
New-Item -ItemType Directory -Path .\data\backups -Force
node services/api/dist/manageDataSnapshots.js preview --data-dir .\services\api\data --all-processes-stopped true
```

Use the reported revision and a **new** output name:

```powershell
node services/api/dist/manageDataSnapshots.js create --data-dir .\services\api\data --output .\data\backups\installation-2026-10-23 --revision "PREVIEW_REVISION" --actor "Florian Hahn" --rationale "Preserve the stopped local installation before further development." --all-processes-stopped true
```

Creation checks the preview again under ownership, copies bounded streams through exclusive writes and flushes each file. It compares every copied hash, rescans the complete source tree and writes the canonical manifest last. The completed snapshot is reread and fully verified before success. A new/removed directory or changed source bytes refuse completion. Empty directories are preserved. Unsupported paths, size/count excesses, links, unreadable files and extra content fail rather than being silently omitted.

```text
installation-2026-10-23/
  manifest.json
  files/
    <original relative directories and files>
```

`manifest.json` is canonical `sodpub-api-data-snapshot-1` JSON with snapshot UUID, time, source version, asserted offline operator/rationale, sorted directory inventory, sorted file path/byte/SHA-256 inventory, total bytes and a source-inventory revision. The returned `manifestSha256` binds the **entire canonical manifest**, including operator evidence. It is distinct from the preview's inventory revision and each payload file hash. Preserve this checksum independently when the snapshot will be transferred or stored elsewhere.

Copy this complete snapshot directory to chosen external storage using the operator's normal storage tools. SODPUB performs no remote upload or storage selection. The following inspection needs only the snapshot and matching application files, without original jobs or a running API:

```powershell
node services/api/dist/manageDataSnapshots.js inspect --snapshot .\data\backups\installation-2026-10-23 --manifest-sha256 "INDEPENDENT_MANIFEST_SHA256"
```

Inspection checks the exact two-entry root layout, canonical manifest, limits, complete tree, every file hash and the optional independent manifest pin. Missing, extra, damaged or linked files refuse the whole observation. Omitting the pin is reported as `not-provided`; internal hashes are not a signature or independent origin attestation. This is a directory snapshot, not an arbitrary ZIP extractor.

## Restore and verify before starting

Keep the original installation stopped. Restore to an **absent new directory**, with the exact expected manifest hash, actor and rationale:

```powershell
node services/api/dist/manageDataSnapshots.js restore --snapshot .\data\backups\installation-2026-10-23 --output .\data\restored-installation --manifest-sha256 "INDEPENDENT_MANIFEST_SHA256" --actor "Florian Hahn" --rationale "Restore the independently checked stopped snapshot into a new directory." --all-processes-stopped true
node services/api/dist/manageDataSnapshots.js verify-restore --snapshot .\data\backups\installation-2026-10-23 --data-dir .\data\restored-installation --manifest-sha256 "INDEPENDENT_MANIFEST_SHA256" --all-processes-stopped true
```

Restore first verifies the complete source snapshot and refuses a different SODPUB source version. It acquires ownership in the new destination, writes `.api-restore-in-progress.json`, copies the exact original tree, verifies the destination, and rechecks the complete original snapshot. A separate canonical `.api-data-restorations/<restoration UUID>.json` records the destination operator, source snapshot/hash/version, byte/file counts and timestamps. Historical source files and earlier restoration receipts remain unchanged. The final receipt is reread before the barrier is removed and ownership released.

`verify-restore` is a separate offline comparison **before the new API's first start**. It checks the original pinned snapshot, every original destination byte and directory, and exactly one additional matching restoration receipt. Additional, missing or changed data refuses verification. It can reconcile a lost successful restore response without creating another copy. Once the API writes new monitoring/audit or domain state, this exact initial-state comparison may correctly stop matching; it is not a health check or an incremental backup.

After verification, explicitly configure the matching API's `SODPUB_DATA_DIR` to the restored directory and start **one** instance. Do not run both the original and restored installation against the same live connector accounts. The tool neither configures nor starts them. Current source/profile/implementation/account and approval checks still apply. Historical completion does not authorize another operation or portal transfer; existing interruption/recovery rules remain in force. Matching the version string is not proof of identical executable code or a preserved environment; preserve the intended source/build separately.

## Interrupted attempts and diagnostics

Creation never reuses an existing output name. An interrupted snapshot directory remains on disk and may lack a valid final manifest; `inspect` determines whether the exact existing bytes form a complete snapshot. A lost successful response can be reconciled this way. No partial snapshot is silently resumed, repaired, promoted or deleted.

An interrupted or failed restore **retains its ordinary owner claim and its restore barrier**. This blocks older cooperating binaries through the established owner protocol. The updated API also refuses a restore barrier even if the ordinary owner claim was separately removed. A hard process/disk failure can leave a partially written marker; its mere presence still blocks updated startup. Never clear a barrier to make a partial destination serve data. Keep it offline, inspect it, and restore the valid snapshot into another new directory:

```powershell
node services/api/dist/manageDataSnapshots.js inspect-restore --data-dir .\data\restored-installation
node services/api/dist/manageDataOwnership.js inspect --data-dir .\data\restored-installation
```

`inspect-restore` is read-only and does not acquire ownership. `no-barrier` means only that this barrier is absent; it is **not** successful-restoration evidence. Use the pinned `verify-restore` operation for that. A malformed/unreadable marker is an error, not absence. Offline ownership recovery remains a separate action and does not repair a restored payload or remove its barrier. There is no resume/delete/barrier-clearing command in this tool.

## Bounds and interpretation

| Bound | Limit |
|---|---|
| Payload files | 10,000 |
| Directories | 4,096 |
| Individual file | 512 MiB |
| Complete payload | 2 GiB |
| Canonical manifest | 8 MiB |
| Relative path / depth | 512 characters / 32 components |
| Copy/hash buffer | 64 KiB, with periodic ownership/cancellation checks |

Portable paths refuse traversal, absolute/empty components, backslashes, Windows reserved names/characters, trailing dots/spaces, oversized components and case-folded collisions. Original names are preserved rather than sanitized. Current owner, maintenance and restore-barrier files are excluded at the root; historical ownership-recovery records are payload data and remain preserved. Limits refuse complete actions without eviction, truncation or a partial-success report.

The claim coordinates cooperating local writers. It is not distributed fencing, protection against a privileged manual filesystem writer, complete OS/filesystem snapshot semantics or a power-loss durability certificate. Stored raw journals may include interrupted work; the snapshot tool does not reinterpret them. It preserves damaged or incomplete domain records as their exact original bytes rather than declaring them semantically valid or repairing them. File consistency does not establish domain validity, personal authentication of the offline operator, publication permission or empirical effectiveness. The actual study remains deferred. See the [verification record](../research/api-data-snapshots-verification-2026-10-23.md).
