# Explicit capacity profiles for offline API-data preservation

Unreleased source implementation, **7 November 2026**, after finalized **1.145.0**. This extends the existing [whole-directory snapshot workflow](api-data-snapshots.md), retaining its original ownership, new-directory, complete-copy and restoration rules. All new profile/format/large-inventory/interruption/native/Docker acceptance remains deferred to **23–30 November**.

## Two finite policies

Capacity is an operational resource policy, separate from dataset/full evidence profiles and scientific survey rankings. Omitting `--capacity` retains `standard` and the original version-1 snapshot/receipt layout. `research` must be explicitly selected for both preview and create; it produces version-2 manifests and restoration receipts.

| Bound | Standard | Research |
| --- | --- | --- |
| Complete source files | 10,000 | 100,000 |
| Complete source directories | 4,096 | 32,768 |
| Source bytes | 2 GiB | 32 GiB |
| One file | 512 MiB | 512 MiB |
| Canonical manifest | 8 MiB | 64 MiB |
| Relative path/depth | 512 characters / 32 components | Same original limits |

Neither profile truncates inventories or excludes private working revisions, drafts, histories or archives. Unsupported paths, hard links, symlinks, special files, ownership claims and restore barriers retain their original handling. The profile does not collect external databases/configuration/software or raise another component's independent resource limits. Full arrays/canonical JSON remain in memory; these ceilings are not a measured RSS/performance guarantee or a paged/streaming-manifest implementation.

## Bound format, preview and restoration

Version 1 accepts only its original exact fields and standard limits. Version 2 requires `capacity: research`; unknown profiles, version/profile combinations and extra fields fail. The research preview revision binds both capacity and the complete inventory. The ordinary standard revision remains the original inventory binding. Inspectors first enforce a finite outer read ceiling, then require the selected format's own manifest limit, exact canonical bytes, source revision and optional external manifest pin. Restore always requires the external manifest pin and derives capacity from that checked manifest; command-line callers cannot override it.

All full source, copy, post-copy, payload-inspection, restored-directory and receipt comparisons use the same selected policy. Research observations identify their new format/profile. Existing default callers and stopped-container collection retain standard policy unless their own explicit code/request path selects otherwise. The shared stopped two-pass observation helper accepts the profile for future connected callers; no existing native/container request is silently reinterpreted.

Restoration verification reserves exactly one extra file, one directory and at most 16 KiB for the new restoration receipt. This observation allowance does not enlarge the original payload budget: verification still requires precisely the original directories/files plus the single expected `.api-data-restorations/<uuid>.json`, its checked contents/hash/profile and original source counts/bytes. It does not permit arbitrary extras. A later snapshot counts all then-current data, including prior receipts, against its chosen capacity; growth may require a larger supported policy rather than deleting evidence.

## Explicit offline use

Stop every API, development coordinator/restart policy and maintenance process using the actual data directory first. These are instructions for the maintainer, not commands executed during implementation:

```powershell
node services/api/dist/manageDataSnapshots.js preview --data-dir .\services\api\data --capacity research --all-processes-stopped true
node services/api/dist/manageDataSnapshots.js create --data-dir .\services\api\data --output .\data\backups\research-snapshot --capacity research --revision COPY_PREVIEW_SHA256 --actor "Maintainer" --rationale "Preserve the complete research data installation" --all-processes-stopped true
```

The output's parent must exist and the target must be new and outside the source. The original `inspect`, `restore`, `verify-restore` and owned-restoration verification entry points select policy from the manifest; their existing pins, stop confirmation, same-application-version and independent ownership remain required. No new npm alias, automatic retry, deletion, merge, ownership recovery, API start or service is added.

## Remaining whole-installation connections

The larger standalone data path does not make every deployment operation support 100,000 files. The separate [installation capacity extension](installation-capacity.md), completed in source on 12 November, now connects explicit research preservation (160,000 files) and preparation (320,000 files), with policy-bound headers and separate original/restored payload accounting. Original standard ceilings remain 14,000 and 26,000 files. The separate [native capacity extension](native-capacity.md) now propagates policy through preparation, stationary/stopped observations, explicit resume and controlled replacement/history. The separate [stopped-container capacity extension](container-capacity.md) now connects research streams, staging and ordinary snapshots. [Docker replacement](deployment-replacement.md#capacity) now carries the selected capture/candidate policies through copies, current checks and retained history. Existing-container stop/resume is state based and does not inventory API files. No container transfer or combined installation action is executed or newly certified here. Remaining deployment policy propagation, source/environment completeness and actual recovery remain technical completion work. See the original [snapshot implementation record](../research/snapshot-capacity-implementation-2026-11-07.md) and the newer installation guide.
