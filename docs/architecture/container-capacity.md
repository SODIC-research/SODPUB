# Explicit capacity for stopped-container API-data capture

Unreleased source implementation, **12 November 2026**. The existing [stopped-container capture](container-data-snapshots.md) now connects an explicit research policy to both complete Docker archive streams, retained pass evidence, private staging, ordinary snapshot normalization and local inspection. Functional, Docker, interruption and recovery verification remain deferred to **23–30 November**.

## Select the policy in the pinned request

The original `sodpub-container-data-request-1` format retains the standard limits and original fields. Research capture uses `sodpub-container-data-request-2` with `capacity: research`; all original lifecycle pins, exact full API container identity, actor/rationale and exclusive-writer/stopped-maintenance/external-writer acknowledgements remain required. See the [research request template](../../examples/deployment/container-data-snapshot-request-research.json). Replace every illustrative identity, path and hash before pinning the final bytes. Existing CLI flags remain unchanged; no policy is inferred from observed file counts.

Research request, attempt, pass and result evidence uses explicit version 2 with the same capacity. The research scope identifies an ordinary **version-2** API-data snapshot from the private copy; the original version-1 scope remains for standard capture. Both pass revisions bind capacity and the complete inventory through the shared snapshot revision input/canonical JSON. The selected policy then reaches the existing stopped local observation and ordinary snapshot producer, without rewriting retained Docker-origin evidence as a local source ownership claim.

Local inspection requires matching request/attempt/result/pass/snapshot policies, exact byte proofs and profile-bound revisions. Research inspection reports version 2, including for the explicitly limited request/attempt-only partial state. Complete outcome/content/source/software comparisons, result pins/checksums and snapshot checks remain required. Inspection does not contact Docker or reopen original source locations. CLI capture summaries identify research capacity; standard output retains its original field set.

## Stage limits

| Limit | Standard (original) | Research |
|---|---|---|
| Complete payload | 10,000 files; 4,096 directories; 2 GiB | 100,000 files; 32,768 directories; 32 GiB |
| Each Docker TAR stream | 2 GiB + 32 MiB | 32 GiB + 512 MiB |
| TAR headers | 30,000 | 300,000 |
| Accumulated PAX content | 4 MiB | 64 MiB |
| Retained pass/inventory metadata | 8 MiB | 128 MiB |
| Ordinary snapshot manifest | 8 MiB | 64 MiB |

All bounds apply together. The ordinary producer retains its own complete-inventory/manifest envelope, so not every combination of maximum counts/path lengths/metadata fits. No restoration-observation overhead allowance is applied to captured payload. Per-file API bounds remain **512 MiB**, portable paths/depth remain **512 characters / 32 levels**, per-PAX content **64 KiB**, input chunks **1 MiB** and zero-only trailing content **1 MiB**. Original request/result/attempt, source-history and phase-observation limits remain independent and unchanged. The four-hour cooperative operation bound remains, with no throughput guarantee.

The cursor receives an explicit selected bound for each stream and still consumes bounded chunks. Existing checksum/USTAR/PAX parsing, fixed `/app/data` root, type/path/case/duplicate checks, strict padding/end blocks, regular-file/directory-only behavior and complete content hashing remain. Sparse files, links and unsupported representation-changing extensions are still refused. The owned Docker client command/actual-close/cancellation protocol is unchanged; this workflow does not start, stop or execute a container.

The original staging copy is retained, then the ordinary snapshot creates another complete payload copy. A 32 GiB payload can therefore require at least **64 GiB of retained payload space**, plus metadata, histories and temporary ownership/receipt overhead; two full remote archive streams also transfer the payload twice. There is no aggregate disk reservation, whole-installation quota or paged metadata here. Available memory/disk and actual completion within the deadline require independent verification. Partial data/evidence remains for diagnosis; no automatic deletion, reuse, pruning, retry or owner/barrier recovery is added.

## Delivery boundary

The resulting ordinary research snapshot can be selected by [installation preservation/preparation](installation-capacity.md) and the separate [native capacity path](native-capacity.md). [Controlled Docker replacement](deployment-replacement.md#capacity) now propagates the selected origin/candidate policy through those copies, data/receipt checks and retained lifecycle history. Existing-container stop/resume does not perform a separate API-file inventory. Capture alone does not establish a successful Docker restore, service handoff or complete external-service backup.

Final-window verification must include unchanged standard behavior, unknown/mismatched policy/scope/version/pin rejection, large complete streams and metadata, per-file/path/PAX/TAR bounds, source changes, failed/aborted/partial clients, actual ownership/staging/snapshot behavior, local-history-only inspection and real Docker recovery. See the [implementation observations](../research/container-capacity-implementation-2026-11-12.md) and [delivery plan](../technical-delivery-2026-11-30.md). No dependency, HTTP route, Compose/nginx setting, service or release version changes.
