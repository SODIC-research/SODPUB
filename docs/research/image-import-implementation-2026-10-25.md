# Controlled selected-image import — 2026-10-25

## Scope and evidence boundary

This **Unreleased increment after finalized 1.145.0** connects [prepared installation inputs](installation-materialization-implementation-2026-10-25.md) to an explicit Node operator workflow for selected Docker image contents. It advances the [whole-tool delivery plan](../technical-delivery-2026-11-30.md). The [operator guide](../architecture/installation-image-import.md) describes selection, preconditions, private records, interpretation and limits.

The source compiled successfully. **No new importer, archive converter, daemon probe, journal inspection, image observation, materialization verifier, snapshot, fixture or Docker/browser/recovery scenario was executed.** Compilation and static inspection do not establish native loader compatibility or successful restoration. Actual behavior remains in the planned 23–30 November verification window. Ordinary local development lifecycle/startup observations are recorded separately.

## Implemented programming

- A browser-safe protocol binds the exact prepared-installation/request pins, selected context and expected daemon ID, actor/rationale, available immutable image identities and original gaps. Per-image outcomes distinguish already present, loaded and confirmed, possible unconfirmed effects and unattempted work.
- The Node converter reuses bounded preserved-archive checks. It derives a deterministic single-image Docker TAR stream from the original raw configuration and checked ordered uncompressed layers, with no repository tags/reference metadata. Repeated layer references retain their order. Stream bytes and SHA-256 have a separate method identifier; original archives remain unchanged. Native extended-size/header acceptance remains unverified.
- The operator orchestrator validates the pinned pre-start installation, requires stopped-target and exclusive-image-writer declarations and reserves a new private journal. It records a pinned attempt before mutation and syncs each load intention before spawning its owned fixed Docker CLI. Input conversion streams with backpressure rather than buffering an entire derived archive.
- Matching existing immutable image responses are checked again and skipped. Ambiguous inspection never becomes assumed absence: a bounded successful ID listing can establish only that the selected ID was not listed in those responses. After a load, CLI completion, expected configuration/platform/ordered-layer responses and the selected daemon identity are required for confirmation.
- Step/result records bind actual retained bytes and preserve unknown outcomes. A failure stops the loop; there is no automatic retry, deletion, retagging, rollback, container operation or service startup. Cancellation terminates and awaits only the owned CLI; daemon effects can remain unknown.
- Separate offline inspection checks attempt/result pins and step evidence. A missing final result remains unknown. A new read-only observation writes an independent receipt and never changes a historical import outcome or reloads an image.
- An explicit CLI, editable request template, source inventory and root README/status/changelog/guides connect this operation to installation preparation and remaining deployment work. There is no new HTTP route, daemon socket, dependency, npm alias or version change.

## Observed local checks

Private evidence is under `data/implementation-image-import-2026-10-25/`.

| Check | Result | Boundary |
|---|---|---|
| Final core compilation | Exit 0 | Protocol, archive-stream generation and daemon-query source compiled. |
| Final API compilation | Exit 0 | Import orchestrator, journal inspection, observation and CLI source compiled. |
| Final `npm run build` | Exit 0 | Five workspaces and four local build records; the existing Vite large-chunk warning remains. |
| Final `npm run check` | Exit 0 | Type/syntax checking across five workspaces only. |
| New operation behavior | Not executed | No conversion, load, new probe, journal inspection or observation command was exercised. |

Final local build records share selected source digest `48428080e118f724370a2beed333bd44b4741154a5fac6d66da4356db0a4a336`: **977 selected files / 12,678,357 bytes**. Selected outputs are API **1,992 files / 11,544,797 bytes**, worker **1,473 / 7,745,030**, frontend **33 / 1,944,270**, monitor **20 / 76,361**. These are selected file inventories, not lines of code, image IDs, complete environment preservation or evidence of successful deployment.

Static observations retain source/configuration/document fingerprints, the three new compiled modules, original local build documents and the frontend public summary. Build-document identity and source/output inventory digests are recomputed from those actual documents without importing application operations. Root package/lock/OpenAPI bytes are compared with the preceding implementation record; guide links and request-template JSON syntax are inspected without calling the new workflow.

Root and five-workspace versions remain **1.145.0**. The finalized source ZIP remains pinned to `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`; it was not regenerated, tagged, pushed or published. This increment remains Unreleased.

## Remaining completion obligations

Real Docker compatibility, supported archive representations, large/duplicate/empty layers, tag-free import semantics, skipped/missing/ambiguous images, context changes, bounded resources, cancellation, transport loss and interrupted/partial journals need actual verification. The operator declarations do not fence an uncooperative external writer. Sequential observations are not an atomic view, and daemon responses are not cryptographic attestation. Local file sync/private modes do not establish Windows ACL confidentiality or power-loss durability.

Original missing images, mounted/external data and other preserved gaps remain visible. Safe runnable configuration, host/platform compatibility, external-system restoration and actual service/portal behavior still require implementation or separate evidence. No production-readiness or scientific-effectiveness result follows from compilation. The scientific survey ranking compares **SODPUB with other tools** and remains separate; no ranking, score, weight selection or empirical result was produced.

The ordinary coordinated development session was cleanly stopped before executable source edits. Its restoration, process/ownership observations and the three legacy startup requests are retained separately from new-feature verification.

Before restoration, fresh process/port observations showed no other development process/listener and no claim, maintenance gate or restore barrier in either possible local data root. One ordinary coordinated API/frontend session was restored; the active API claim matched its direct coordinator child and the frontend its direct sibling. The existing health, access-configuration and frontend requests returned HTTP 200. No new image/materialization operation was invoked by those requests.

Final static observations retained **19 source/configuration/document fingerprints**, all three new compiled modules, four consistent local build records and their public frontend summary. Root package/lock/OpenAPI bytes and the finalized source archive were unchanged; inspected local guide links existed. These observations use actual source/build bytes without importing application operations.
