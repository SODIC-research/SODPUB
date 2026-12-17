# Installation-input preservation implementation — 2026-10-25

## Scope and evidence boundary

This **Unreleased increment after finalized 1.145.0** advances the [Node/Docker delivery target](../technical-delivery-2026-11-30.md) from selected identities toward actual selected-byte preservation. A Node operator workflow binds the [deployment observation](deployment-observation-implementation-2026-10-25.md) to selected image/configuration/profile/snapshot/backup material. The [operation guide](../architecture/installation-preservation.md) separates preserved inputs, declared coverage and verified recovery.

The new implementation compiled successfully. **No new image export, archive parser, preservation create/inspect, snapshot operation, Docker load/start, fixture or functional/browser scenario was executed.** Runtime/format/platform/cancellation/interruption/recovery evidence remains deferred to the maintainer's 23–30 November verification window. Source review and successful builds do not establish those behaviors.

## Implemented programming

- Browser-safe image/preservation schemas and guards describe strict selected inputs, exact byte proofs, complete inventories and fixed private scope. Only those protocols enter the public core barrel; Node filesystem/Docker preservation remains outside web request handlers.
- An image helper streams the fixed immutable-ID Docker save command through bounded writes/backpressure into an exclusive private file. It observes immutable image identity before/after, syncs output, retains failures and inspects the completed archive. Supplied archives retain their original pins without rewriting/extraction.
- A bounded uncompressed outer TAR reader checks checksums, safe/unique paths, supported metadata, stream termination and addressed blob bytes. Supported Docker manifests or single-image OCI descriptor paths bind the expected configuration hash/platform/ordered uncompressed layer DiffIDs. Plain/gzip layers are checked; unsupported variants fail explicitly. Hybrid Docker binding does not establish load-ready OCI compatibility.
- The preservation orchestrator copies the exact request/attempt/deployment/build records, every selected configuration, all selected locked profile assets, optional original checked API-data snapshot and selected opaque files. API snapshot inspection/format is reused, including empty-directory/payload preservation, rather than replaced by another backup format.
- A shared writer accounts for all retained bytes and caps copies/image exports at the remaining allowance before writing. File/directory proofing refuses linked/nonregular/colliding paths, claimed data/maintenance ancestors, source/output overlap and marker-named output reservations. Files use exclusive creation/sync; partial output remains on failure.
- The explicit CLI creates private new-output artifacts or inspects a pinned retained package offline. Inspection treats saved source paths as data, enforces original request/archive pins, checks expected retained paths and repeats deployment/API/image/profile/inventory checks. It performs no data restoration, image load, service start or portal operation.
- Coverage records keep unconfirmed configuration, unavailable images, uncovered mount references and unpreserved declared external dependencies explicit. Mount references/external lists are operator declarations, not proof of current mounted contents or exhaustive discovery. Opaque source/backup purpose does not prove source-to-build or database-format equivalence.
- Deployment comparison now separately reports changed original container/Compose expectations and retained image metadata, including changed retrieval identifiers. Missing image observations remain incomplete evidence.

Parallel source reviews identified and corrected substantive omissions before the final build: offline archive-request pin binding, retained deployment reinspection before sealing, complete aggregate write accounting and reservation refusal before creating ownership/restore marker directories. Follow-up source reads confirmed those edits; they were not runtime tests. Initial API compilation additionally required an explicitly declared `never` failure function for TypeScript control-flow narrowing; the corrected API and final full build passed.

Primary interface references were the [Docker image-save documentation](https://docs.docker.com/reference/cli/docker/image/save/), [OCI configuration](https://github.com/opencontainers/image-spec/blob/v1.1.1/config.md) and [OCI layout](https://github.com/opencontainers/image-spec/blob/v1.1.1/image-layout.md). They inform the source contract; actual format/daemon/load conformance remains unexecuted.

## Observed local checks

Private evidence is under `data/implementation-installation-preservation-2026-10-25/`.

| Check | Result | Scope |
|---|---|---|
| Core compilation | Exit 0 | Initial image/protocol sources compiled. |
| Initial API compilation | Exit 2 | TypeScript control-flow narrowing; original diagnostics retained. |
| Corrected API compilation | Exit 0 | Compiled CLI/orchestrator/filesystem helper. |
| Final `npm run build` | Exit 0 | All five workspaces and four local build records; existing Vite large-chunk warning remains. |
| Final `npm run check` | Exit 0 | Five-workspace type/syntax checking only. |
| Image/preservation/inspection/recovery behavior | Not executed | No new function, CLI, fixture, archive, image or snapshot operation was exercised. |

The final local build records share selected source digest `58ac95c40fcc803e9aa63765010dea0b90ed714211394cb71e7921528050dc43`: **971 selected files / 12,596,037 bytes**. Selected outputs are API **1,974 files / 11,367,371 bytes**, worker **1,467 / 7,675,452**, frontend **33 / 1,944,270**, monitor **20 / 76,361**. These are local source/output inventories, not deployment snapshots, lines of code, quality scores or evidence of restored services. Original local build records/public summary and final source/configuration/document fingerprints are retained separately in the evidence directory.

Root/five-workspace versions remain **1.145.0**; no dependency or root npm alias was added. The finalized source archive remains pinned to `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`, with no regeneration, tag, push or publication. Source inventory and the root README/status/changelog/npm/deployment guides now describe the actual implementation and its unexecuted paths.

The first development-restoration terminal became unavailable during an actual session interruption. Fresh global process/listener observations found no running API/coordinator/maintenance process and the retained same-host claim PID absent. The existing offline ownership inspector/recovery tool released only the pinned old ownership metadata and wrote a recovery receipt; subsequent inspection confirmed absent owner/gate/barrier. This was necessary maintenance after the actual interruption, not a new image/snapshot/recovery test scenario. One ordinary coordinated development session was then restored; the active claim mapped to the coordinator's direct API child and the frontend to a sibling child. Existing health, access-configuration and frontend requests each returned HTTP 200. Private records preserve inspection/recovery/session/stop evidence separately from new-feature verification.

Final static observations cover 21 source/configuration/document fingerprints, all six newly compiled modules, four internally consistent local build records, unchanged root package/lock/OpenAPI bytes, existing local guide links and the unchanged finalized source archive. None of these inspections imports or executes the new image/preservation functions.

## Remaining completion obligations

Private originals can contain credentials/personal data already present in configurations, images and snapshots. Requested private modes do not replace institutional access controls/Windows ACLs or encryption; hashing is not anonymity or authenticity. Sequential checks do not provide an atomic snapshot, privileged-writer fencing, signed custody or proven power-loss durability.

The package does not preserve the host's Node/Docker executable environment, prove an exact signed collector origin, infer missing configuration/services, validate opaque external backups, perform image load/configuration materialization or restore any service. Selected snapshots may represent different times. Actual code/source equivalence, complete mounted/external contents and post-restoration behavior remain separate evidence. Even a package with no declared gaps is not a demonstrated recoverable installation.

The final-week work must exercise real compatible archives and Docker versions/platforms, malformed/unsupported input, bounds/cancellation/child closure, exclusive/partial output behavior, complete inspection, actual controlled recovery and portal handoff. The scientific survey ranking of SODPUB versus other tools remains a separate planned workstream; no ranking or empirical result is produced here.
