# Selected Docker deployment observations

Unreleased after finalized **1.145.0**. A dependency-free Node operator CLI connects recorded [build identities](build-deployment-identity.md) to selected Docker container/image observations. Its capture, tar reader, offline inspector and comparison are **source implemented; runtime verification remains deferred** to 23–30 November. No new Docker capture, CLI inspection/comparison, container command, image pull or browser scenario was executed by the agent for this increment. See the [implementation record](../research/deployment-observation-implementation-2026-10-25.md).

The existing generated deployment/readiness files describe intended operation. These new observations retain selected actual responses when an operator explicitly runs the CLI. A complete observation means its bounded selection was captured consistently; it does not mean the installation is healthy, complete, reproducible from these files alone or suitable for production.

## Operator workflow

Use Node.js 22 or later and the trusted compiled core from the selected source checkout. The operator's Docker CLI/context must already be configured. Build through the ordinary `npm run build`; no new root npm alias or dependency is introduced. The API/frontend receive no Docker socket or daemon-access endpoint.

1. Prepare a private request using the [configuration template](../../examples/deployment/deployment-request.json). Set a stable installation identifier, the explicit Docker context, exact container names/IDs, component roles and expected Compose project/service labels. The template's project/container names are examples to replace, not auto-detected values. Add optional worker/monitor and external service selections only when intended.
2. Select local configuration files by stable logical ID. Paths resolve relative to the request file. The template path `../../docker-compose.yml` is correct in `examples/deployment/`; after copying to `data/deployment-request.json`, change it to `../docker-compose.yml`. Hashes are collected, while file contents and paths are not embedded in the observation. Keep the original request/configuration separately under institutional access controls.
3. Optionally set `expectedSourceSha256` from the chosen component build records. `null` still compares available SODPUB source declarations with one another. `declaredProfiles` is an operator declaration, never a claim that Docker proved the active Compose profile set. All IDs, inputs and the declared selection remain bound to the exact request bytes.
4. Calculate the request SHA-256 and explicitly capture into a **new** directory whose parent already exists. The tool does not overwrite, clean or reuse an output directory.

PowerShell example, after editing the private request:

```powershell
$deploymentRequestPin = (Get-FileHash -LiteralPath data/deployment-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node packages/core/dist/deploymentObservationCli.js capture --request data/deployment-request.json --request-sha256 $deploymentRequestPin --output data/deployment-observation-2026-11-23
```

On other shells, pass the lowercase SHA-256 produced by the institution's hash tool to the same explicit options. This documentation example was not run. Choose output outside source/dependency/build directories and outside any claimed API/maintenance data tree. An active data-volume claim is not removed or bypassed. Normal development need not be stopped to observe a separate Docker installation, but concurrent deployment changes can make the observation partial.

The capture result prints the directory, capture UUID, observation state, source agreement and **exact `capture.json` SHA-256**. Preserve that pin independently. Reading an adjacent mutable checksum file alone is not independent evidence of authenticity.

```sh
node packages/core/dist/deploymentObservationCli.js inspect --manifest data/deployment-observation-2026-11-23/capture.json --sha256 LOWERCASE_CAPTURE_SHA256
node packages/core/dist/deploymentObservationCli.js compare --before data/deployment-observation-before/capture.json --before-sha256 LOWERCASE_BEFORE_SHA256 --after data/deployment-observation-after/capture.json --after-sha256 LOWERCASE_AFTER_SHA256
```

`inspect` and `compare` are offline. Their successful exit means the pinned retained evidence passed the inspector, including partial/failed observations where structurally valid. It does not change their observation state or establish current service availability. Comparison requires the same declared installation ID and uses stable selection/configuration IDs. It reports changed container/image/build/source, Compose binding, runtime state, isolation, ports, mount/network bindings and selected configuration bytes. Collector files, Node runtime and Docker client version changes remain separate context. Missing observations remain explicitly incomplete. The output is an operational comparison of retained installation observations, separate from the scientific tool-survey ranking.

## Preserved evidence

The request schema is `sodpub-deployment-request-1`; the result schema is `sodpub-deployment-observation-1`.

| Artifact/field | Evidence scope |
|---|---|
| `attempt.json` | Initial fixed UUID/time, request proof, explicit container/component/Compose selection and configuration IDs. Written before Docker observations. |
| `capture.json` | Final observation, exact request/attempt proofs, per-selection results/findings and explicit evidence limits. |
| `capture.sha256` | Convenience checksum checked against the independently selected manifest pin by the offline inspector. |
| `builds/<selection-id>.json` | Exact bounded valid full build record copied from that fixed container ID. Invalid records are not retained as trusted metadata. |
| Observer files | Selected on-disk collector/CLI/protocol/version modules plus root/core package and root lockfile proofs, with a group digest. The actual `.ts`/`.js` execution mode, Node version/platform/architecture and Docker client version are separate observations. |
| Engine | Selected daemon ID/version/OS/architecture/kernel/operating-system responses before and after capture. The context is explicit for every Docker invocation. |
| Containers | Resolved full ID, name, creation, local image ID, declared image reference, selected Compose labels, status/health/restart observations, isolation and restart policy. |
| Image | Actual referenced local image ID, available registry digests, OS/architecture/variant, creation/size and ordered filesystem layer identifiers. Empty registry digest lists stay empty. |
| Ports/networks/mounts | Observed published bindings, named network IDs, volume names, mount destinations/read-write flags and hashes of mount source locations. No volume contents or raw host mount source paths are saved. |
| Configuration | Before/after file byte counts and SHA-256 under stable IDs. No automatic discovery, interpolation, environment dump or configuration-content archive. |

Collector module proofs identify selected on-disk files; they do not attest bytes already loaded in memory. They are rechecked before sealing, as are the request, selected configuration files, Docker client and selected engine. Subsequent container/build reads use the resolved full container ID. Each container projection and embedded build record is read again to detect observed changes. Different health/status/restart readings also make a row partial; no automatic retry hides changes.

The [Docker inspect documentation](https://docs.docker.com/reference/cli/docker/inspect/) and [formatting reference](https://docs.docker.com/engine/cli/formatting/) describe selected template output. The [image inspection reference](https://docs.docker.com/reference/cli/docker/image/inspect/) is the source for the image observation command. Compose's [canonical project/service labels](https://docs.docker.com/reference/compose-file/services/#labels) provide the optional expected binding. These references were consulted during source work, without executing the new Docker operations.

Build records use the fixed image-local paths from the build guide. The CLI reads them using [container copy to a tar stream](https://docs.docker.com/reference/cli/docker/container/cp/), available for running/stopped containers. It does not execute a process inside the container. A bounded tar reader accepts one expected regular JSON file, supported timestamp/path PAX metadata and ordinary ustar headers, checks size/checksum/termination and rejects links, extra files, unsupported metadata and oversized/truncated streams. It never extracts archive paths onto disk. Unsupported streams produce incomplete build evidence; compatibility needs real Docker verification.

## Observation states and retention

- **Complete:** all requested containers/images/required embedded SODPUB records were captured, before/after selected responses agree, optional Compose/source expectations hold, observer/request/configuration proofs remain consistent and selected daemon/client observations remain stable. A stopped or unhealthy container can still have a complete observation.
- **Partial:** some selected observations are unavailable, changed or inconsistent. Findings remain attached to the logical selection. Mixed recorded SODPUB source identities are visible separately. An unselected service is outside scope rather than implicitly down or absent.
- **Interrupted/failed:** cancellation, the overall deadline or a capture-level failure prevented completion. Observed prefixes retain their limits and unobserved selections stay unobserved. No resume, replay, repair or cleanup starts automatically.

Capture exits 0 for complete, 2 for partial and 1 for interrupted/failed/error. SIGINT/SIGTERM cooperatively cancel the tool's owned read-only Docker CLI subprocess and wait for its closure. No container is started/stopped/recreated, no image is pulled/saved/loaded, and no API/data claim is mutated. Read/copy failures retain generic findings; daemon stderr is bounded/discarded rather than copied into potentially shared receipts.

Outputs use exclusive creation and file sync, with requested directory mode 0700/file mode 0600. On Windows, inherited ACLs still need the operator's protection. Filesystem errors or arbitrary interruption can leave only an attempt or incomplete files. A missing final manifest/checksum or unexpected partial build file is not a completed inspectable capture. Retain the directory for diagnosis and choose another new output; the tool does not infer permission to delete it. Neither file sync nor checksums assert power-loss durability, tamper resistance or a signature.

Limits are 16 explicit containers, 32 configuration files (4 MiB/file, 16 MiB/pass), 4 MiB result/build documents, 256 KiB projected Docker JSON, 20 seconds per Docker command and a five-minute cooperative capture deadline. The strict input schema refuses unknown/duplicate options and selection IDs; source/build/data paths and stdout/stderr sizes are bounded. Unsupported daemon/template/platform shapes remain unavailable observations pending explicit compatibility work.

## Remaining reproducibility requirements

This is private operational/research evidence. IDs, resource names and file/location hashes can reveal information or permit guessing; hashing is not anonymization. Preserve the original chosen source/build records and separate protected configuration/credential material according to institutional requirements before releasing a redacted derivative. A changed/redacted document requires its own identifier/pin and must not claim the original document hash.

Actual image bytes and Node/Docker binaries, installed dependency bytes, secret/configuration contents, volume/profile contents, network/service behavior and external portal state are **not preserved or restored by this tool**. Keep chosen image/source artifacts and use the [exclusive offline data snapshot/restore workflow](api-data-snapshots.md) for its distinct API-data scope. Plan separate preservation for profiles, external databases/object storage and credentials. A digest can identify required material without making it available for future execution.

The separate source-implemented [private preservation workflow](installation-preservation.md) now retains explicitly selected image archives/configuration/profile files and existing snapshots against a pinned observation. Its runtime and restoration behavior remain unverified. The observer itself still performs no archive export or backup, and declarations alone do not prove actual mounted/external contents were preserved.

Multiple sequential reads are not an atomic Docker/filesystem snapshot. They cannot rule out a change and reversal between reads, a mutable container filesystem, mounted code over a recorded image, spoofed metadata or a compromised daemon. Build/source agreement compares embedded declarations, not loaded executable bytes or a signed provenance chain. Runtime Docker/tar compatibility, malformed-record/cancellation/interruption handling and real deployment handoff remain verification work in the [delivery plan](../technical-delivery-2026-11-30.md).
