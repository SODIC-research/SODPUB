# Explicit capacity across installation preservation and preparation

Unreleased after **1.145.0**, source implementation completed **12 November 2026**. The explicit [API-data snapshot policies](snapshot-capacity.md) now connect to [private installation preservation](installation-preservation.md) and [new-directory preparation](installation-materialization.md). This extends the filesystem workflow that retains selected original environment inputs alongside API data. Functional, large-inventory, recovery and Node/Docker acceptance remain deferred to **23–30 November**.

## Select and retain the policy

Existing `sodpub-installation-preservation-request-1` requests retain the `standard` policy, exact original fields and version-1 output. To opt in, keep all existing request fields and change its header to:

```json
{
  "schemaVersion": "sodpub-installation-preservation-request-2",
  "capacity": "research"
}
```

This fragment shows the header only. The [complete research request template](../../examples/deployment/installation-preservation-request-research.json) includes the other required fields; replace its illustrative paths, hashes, image identities and coverage declarations. Pin the final request bytes using the existing CLI procedure. Unknown policies, `standard` on version 2 and extra capacity fields on version 1 are refused.

The selected API snapshot is inspected before reserving the preservation output directory. A version-2 `research` snapshot requires a `research` preservation request even when its actual payload is small. There is no automatic promotion based on file counts. A research preservation may also retain a standard snapshot. Existing target/source separation and exclusive creation remain required.

Preservation retains the original request and emits `sodpub-installation-preservation-2` with `capacity: research`. Inspection binds the request policy to this header and inspects the retained snapshot under its own checked policy. The copied manifest is retained unchanged with the original snapshot pin.

The preparation request remains `sodpub-installation-materialization-request-1`. Its pinned preservation selects capacity; there is no independent override or new command flag. Research output uses `sodpub-installation-materialization-2` with `capacity: research`. Pre-start verification requires the header and retained preservation to agree. CLI summaries and inspection/verification observations identify research results with version 2; standard results retain version 1 and their original field set.

## Capacity limits

All limits apply together; maximum file counts do not guarantee that every combination of paths, metadata and file sizes fits.

| Selected inventory | Standard | Research |
|---|---|---|
| API snapshot payload | 10,000 files; 4,096 directories; 2 GiB | 100,000 files; 32,768 directories; 32 GiB |
| API snapshot manifest | 8 MiB | 64 MiB |
| Preserved installation inventory | 14,000 files; 8,192 directories; 64 GiB | 160,000 files; 65,536 directories; 64 GiB |
| Preservation metadata | 8 MiB | 128 MiB |
| Prepared installation inventory | 26,000 files; 14,000 directories; 72 GiB | 320,000 files; 131,072 directories; 128 GiB |
| Preparation metadata | 32 MiB | 256 MiB |

Preservation retains the original API snapshot, environment inputs and evidence. Preparation copies the complete original preservation and separately restores API payload into its new runtime directory. These are distinct copies; inventory and byte accounting cover both. Final manifests/checksums are excluded from their own inventory but included in the total byte limit. The independent original snapshot/file/path limits still apply inside the copied payload.

Installation per-file limits remain 8 GiB, portable paths 768 characters/48 levels, requests 256 KiB, configuration 4 MiB/file, profile locks 8 MiB, and profile assets 32 MiB/profile with eight profiles/64 assets each. API payload files retain their separate 512 MiB bound and shorter path/depth limits. Image selection, archive inspection, aggregate remaining-byte checks, one-hour cooperative operation deadlines and source/target identity checks remain. Larger capacity does not increase per-image limits or promise completion within the deadline.

Creation and inspection use the same selected inventory limits. Initial header reads have a finite research ceiling; after parsing/pin/contract admission, header bytes must also fit their declared policy. Metadata is still retained/parsed/serialized as complete bounded JSON, with additional in-memory copies and maps. This implementation is not paged or an installation-wide RAM/disk reservation. Streaming file copies and indexed expected-file lookup avoid buffering whole payload files and repeated full-inventory searches.

## Boundaries and deferred verification

Existing path, link/hardlink, input pin, exact layout, stable-copy, private-mode, source recheck, no-overwrite, restoration receipt and offline ownership/barrier checks remain in force. Failures retain incomplete output; no automatic replay, cleanup, claim recovery or service start is added. Unredacted selected inputs require the same private storage as the original workflow.

The separate [native capacity extension](native-capacity.md) now propagates policy through native preparation, stationary/stopped observations, explicit resume and controlled replacement/history. The separate [stopped-container capacity extension](container-capacity.md) now connects research streams, staging and ordinary snapshots. [Docker replacement](deployment-replacement.md#capacity) now carries those policies through complete copies, checks and retained history. Existing-container stop/resume is state based. Source/environment completeness, external databases, portal behavior, Docker transfer and actual recovery still require their own evidence. No new route, dependency, service, release version or change to Compose/nginx is introduced.

Final-window verification must cover original version-1 behavior, all policy/schema/pin mismatches, small research payloads, complete large manifests and both payload copies, resource exhaustion, interruption/partial output, receipt/ownership behavior and real Node/Docker recovery. See the [implementation record](../research/installation-capacity-implementation-2026-11-12.md) and [delivery plan](../technical-delivery-2026-11-30.md).
