# Selected deployment observation implementation — 2026-10-25

## Scope and observed status

This **Unreleased increment after finalized 1.145.0** connects the [build-identity work](build-identity-implementation-2026-10-25.md) to an explicitly selected Docker installation observation. It advances the Node/Docker reproducibility priority in the [delivery plan](../technical-delivery-2026-11-30.md). The new capture, tar reader, offline inspector and installation comparison are source implemented and compiled; **none was invoked against real or simulated deployment inputs**. Tests remain deferred to the maintainer's 23–30 November window.

The [operator guide](../architecture/deployment-observations.md) defines request/result schemas, commands, selection, state semantics, preservation and limitations. Generated plans/readiness checklists remain distinct from observations collected by running this operator tool. A complete observation concerns only its explicit evidence scope, including stopped/unhealthy containers where accurately captured.

## Implemented connections

- Four Node/core modules implement a strict portable request/result protocol, fixed Docker projections and bounded copy-stream reader, capture/offline inspection/comparison, and an explicit CLI. The public core barrel exports the browser-safe protocol only; process/filesystem/Docker behavior is outside web application processes.
- Requests pin explicit installation/context/container/component/Compose expectations, optional expected source digest, declared profiles and selected local configuration IDs/files. The exact request proof is retained; configuration paths/contents and container environment values are not embedded in results.
- Fixed read-only Docker calls resolve full container IDs, actual image/registry/layer identifiers, selected Compose labels, runtime/health/restart/isolation state and port/mount/network bindings. Host mount source paths become location hashes. Subsequent observations and build copies bind to the resolved container ID.
- Embedded full component build records come from fixed image-local paths. A bounded single-file tar reader checks regular-file/metadata/header/size/termination rules without extracting or executing saved code. Build inventories/identity checksums are validated; original valid records are retained separately. Repeated container/build/client/engine reads keep changed/unavailable evidence explicit.
- Selected on-disk collector/CLI/protocol/version files and package/lock metadata receive ordered byte proofs and a group digest. Node runtime/execution mode, Docker client version and before/after selected engine responses remain separate evidence. These are not loaded-memory or signed-origin attestations.
- Exclusive new-directory output keeps an initial attempt, final observation/checksum and selected full build records. Held-file checks, byte/time/selection limits, cancellation and no automatic retry/cleanup preserve partial outcomes. Filesystem or arbitrary interruption can still leave an incomplete attempt rather than an inspectable final capture.
- Offline inspection requires an external manifest pin and checks retained attempt/build documents/checksum and inventory boundaries. Installation comparison requires two inspected captures with the same declared installation ID, reports method/runtime/configuration/binding changes and keeps incomplete evidence explicit. It does not calculate the scientific tool-survey ranking.
- A public editable request template, root README/status/changelog, source inventory and npm/build operations guide connect this workflow. No root script alias, dependency, API route, Docker socket mount, image startup or release-version change was added.

Primary references were the Docker [inspect/formatting](https://docs.docker.com/reference/cli/docker/inspect/), [image inspection](https://docs.docker.com/reference/cli/docker/image/inspect/), [canonical Compose labels](https://docs.docker.com/reference/compose-file/services/#labels) and [container copy](https://docs.docker.com/reference/cli/docker/container/cp/) documentation. They support the chosen source interface; they do not establish runtime compatibility of these unexecuted templates/stream handling.

## Retained local observations

Private evidence is under `data/implementation-deployment-observation-2026-10-25/`.

| Observation | Result | Limit |
|---|---|---|
| Initial core compilation | Exit 0 | Source/type compilation only. |
| Initial ordinary full build | Exit 1 in Vite/esbuild | Sandbox access denial reading the local config/ancestor path; original log/result retained. |
| Full build with appropriate execution rights | Exit 0 | All five workspaces; existing large-chunk warning remains. No test or Docker command. |
| Final full build after consistency updates | Exit 0 | All five workspaces and four generated build identities. |
| Final `npm run check` | Exit 0 | Type/syntax checks for all five workspaces. |
| Deployment capture/inspect/compare | Not executed | No real daemon, fixture, archive parser, malformed input or comparison result was exercised. |

Final local build records share source digest `ae08ab68f9bd838f24334d8780788d6a9d0cbe88689dc65d41b3c3d56c9290af`, **965 selected files / 12,504,153 bytes**. Selected output inventories are API **1,956 files / 11,165,576 bytes**, worker **1,458 / 7,566,567**, frontend **33 / 1,944,270**, monitor **20 / 76,361**. These are local build records generated by the existing build step, not Docker deployment captures. Original records/public summary and source/document/configuration fingerprints are preserved separately in the private evidence directory.

Root/five-workspace versions remain **1.145.0**. The finalized source ZIP remains `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`; no archived release was regenerated, tagged or published. Normal development restoration and the three legacy read-only startup observations are recorded separately from this new feature's deferred runtime evidence.

The previous coordinated development session exited cleanly before source edits. Final process/port/claim inspection found no active conflicting process, listener or claim. One ordinary API/frontend development session was then restored; the active API claim mapped to the coordinator's direct API child, with the frontend as a sibling child. Legacy health/access-configuration/frontend requests each returned HTTP 200. Private records retain the observed session/claim identifiers and controlled stop method. The final static record contains 18 source/configuration/document fingerprints, four consistent local build records, all four newly compiled modules, unchanged root package/lock bytes, existing local guide links and the unchanged finalized archive hash. None of these startup/static observations invokes the new deployment functions.

## Deferred verification and remaining preservation

No functional, unit, fixture, browser, container, image, portal, fault-injection, recovery or ranking test was added or run. The agent did not call the new CLI entry points, Docker projections/copies, tar parser, capture/inspection/comparison functions or API build verifier. Source review/compilation cannot prove real daemon/platform/template/tar compatibility, child cancellation/closure, malformed data handling, exclusive output behavior or interrupted capture semantics.

Complete runtime preservation still requires actual chosen image/source artifacts, protected configuration/credential material, profile caches, API-data backups and external service/data handling. This tool collects selected evidence without archiving those contents or restoring an environment. Hashes do not supply missing material, prove loaded code or anonymize operational identifiers. Sequential observations are not an atomic snapshot or signed provenance; actual verification and institutional deployment handoff remain open.
