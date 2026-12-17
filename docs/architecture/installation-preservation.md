# Private installation-input preservation

The [explicit installation capacity contract](installation-capacity.md) now adds an opt-in research request/header and larger complete inventory/metadata bounds. The standard version-1 procedure and bounds below remain the default. Research snapshots require an explicit research parent; preparation derives that policy from its pinned original. New runtime behavior remains unverified.

The separate [container-origin API-data capture workflow](container-data-snapshots.md) now produces an ordinary API-data snapshot from a checked private staging copy, with original stopped-Docker origin evidence retained separately. Such a snapshot can be selected by this existing preservation workflow; this does not transfer the parent capture's claims into the snapshot or establish actual Docker restore/replacement acceptance. New capture operations remain unexecuted.

Unreleased after finalized **1.145.0**. A Node operator workflow now connects a pinned [Docker deployment observation](deployment-observations.md) to retained image archives, selected original configuration files, locked profile assets, an existing [API-data snapshot](api-data-snapshots.md) and optional opaque backup/source files. **Source implementation and compilation are distinct from deferred runtime verification.** No new image export, TAR inspection, preservation creation/inspection, snapshot creation/restore or Docker load/start was executed by the agent. See the [implementation record](../research/installation-preservation-implementation-2026-10-25.md).

The result preserves selected input bytes with checked bindings. It does not establish that an installation has been restored, that every dependency was selected, or that a particular image will load/run on another Docker/platform version. Real recovery and portal handoff remain in the [delivery plan](../technical-delivery-2026-11-30.md).

## Prepare the private request

Native Node/dependency bytes can additionally be retained with the separate [observed runtime capsule](node-runtime-preservation.md). That capsule is not automatically collected or embedded by this request workflow, and does not replace retained Docker images/OS, selected configuration/profiles, API snapshots or external backups. Its new preparation/inspection paths remain functionally unverified.

Use the trusted compiled working tree from `npm run build`, Node.js 22 or later and the operator's configured Docker context when exporting images. The CLI is outside API/frontend request handlers and receives no web-accessible Docker socket/endpoint. It adds no root npm alias or dependency.

Start with the [editable request template](../../examples/deployment/installation-preservation-request.json). **Replace every placeholder SHA-256/image ID and deployment path.** Template mount/dependency entries illustrate declarations; replace them with the actual selected observation. Paths resolve relative to the request file, so moving the template requires updating paths. Hashes use lowercase hexadecimal.

| Request field | Meaning and required binding |
|---|---|
| `deployment` | Exact retained `capture.json` path and independent SHA-256. Complete or explicitly partial observations are accepted; failed/interrupted ones are refused. |
| `images` | Exactly every distinct available image identity from the selected observation. Each uses `source.kind: docker-save` or a supplied `archive` file with its SHA-256. Unavailable image selections remain explicit gaps. |
| `configurationFiles` | Logical ID, exact file path and SHA-256. Include every observed configuration ID. When its observed state was matched, bytes must agree; additional/private or unconfirmed files are retained with unconfirmed binding. |
| `profileSnapshots` | Logical ID, existing asset directory, lock JSON file and lock SHA-256. Every locked filename/hash is checked and copied; no profile download or normalization occurs. |
| `apiDataSnapshot` | Optional existing snapshot directory and manifest pin. The existing snapshot inspector/format is reused, including full payload checks. This operation does not create a hot backup or bypass its original offline ownership requirement. |
| `supplementaryFiles` | Explicit pinned files with stable ID and purpose `source`, `external-service-backup` or `other`. They are opaque bytes; database/source/archive semantics are not inferred from a filename or purpose. |
| `mountReferences` | Every observed `(selectionId, destination)` gets a selected retained reference or `uncovered`. Before/after mount destinations are included. These are operator declarations, not proof that a snapshot corresponds to current mounted contents. |
| `externalDependencies` | Explicit external-state dispositions. `opaque-backup` must refer to a selected external-service backup file; `not-preserved` remains a gap. An empty list is no discovery proof that the installation has no external dependencies. |

Keep configuration/credentials and the original request on protected institutional storage. This workflow deliberately retains **unredacted private originals**, including credentials already present in selected files, image layers or API snapshots. It performs no automatic credential discovery, environment dump, redaction or publication. A redacted derivative must receive a separate identifier/hash and must not claim to contain the original private bytes.

The existing snapshot commands require all processes for the original API data directory to be stopped and acquire its exclusive ownership. Create/inspect that checkpoint through the [documented procedure](api-data-snapshots.md), then point preservation at the resulting retained snapshot. Do not substitute the live API data directory. Keep selected sources and output outside claimed data/maintenance trees. Preserving a completed old checkpoint while an unrelated installation runs does not prove a common capture time.

## Create and inspect

The parent output directory must exist and the selected output directory must be **new**. Existing directories, source/build/dependency roots, selected input overlap, linked paths and API/maintenance/restore claim ancestors are refused. No owner claim is created, removed or recovered by preservation.

PowerShell example after preparing `data/installation-preservation-request.json`:

```powershell
$preservationRequestPin = (Get-FileHash -LiteralPath data/installation-preservation-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageInstallationPreservation.js create --request data/installation-preservation-request.json --request-sha256 $preservationRequestPin --output data/installation-preserved-2026-11-23
```

Other shells can pass the same lowercase pin from their hash tool. This example was not executed. A successful result prints the exact **`preservation.json` SHA-256**, preservation/installation IDs, file/byte counts and remaining gaps. Preserve that pin independently of the mutable output directory.

```sh
node services/api/dist/manageInstallationPreservation.js inspect --directory data/installation-preserved-2026-11-23 --manifest-sha256 LOWERCASE_PRESERVATION_SHA256
```

Inspection is offline. It checks the original request/attempt, retained deployment, exact complete file-tree inventory, image archive/config/layer binding, configuration/profile pins and the existing API-snapshot format. Saved request paths are treated as data and never used to open original source locations. It does not execute retained code, load images, restore directories or contact services. Exit 0 concerns retained integrity; it does not turn coverage declarations into verified recovery.

## Retained layout

| Path | Preserved content |
|---|---|
| `request.json`, `attempt.json` | Original private request bytes and the initial fixed-ID/time/request/deployment binding. |
| `preservation.json`, `preservation.sha256` | Final scope/coverage/runtime context, component proofs and full inventory; convenience checksum checked against the external pin. |
| `deployment/` | Original selected capture/attempt/checksum and valid original build records, checked through the existing deployment inspector. |
| `images/<image-id-hex>.tar` | Original exported or supplied image archive bytes and independent digest. |
| `configuration/<id>.bin` | Exact selected original configuration bytes under stable IDs. Original filenames/paths remain in the private request. |
| `profiles/<id>/lock.json`, `profiles/<id>/assets/` | Original lock and every selected locked asset. The retained `assets` directory can supply the existing profile import workflow after matching the chosen source lock. |
| `api-data/` | Original checked snapshot format, including manifest, empty directories and complete payload. Use the existing explicit restore workflow separately. |
| `supplementary/<id>.bin` | Selected opaque backup/source bytes. No format, source-to-build equivalence or external-service restoration is proved. |

The sorted inventory includes paths, sizes, SHA-256 and empty directories. Only root `preservation.json`/`preservation.sha256` are excluded to avoid self-reference; their exact bytes are covered by the independently selected manifest pin/checksum. Input/component proofs and expected paths are checked before sealing, followed by another complete inventory observation. Inspection repeats the checks and retains original deployment and archive-source pins.

The collector records its SODPUB version, Node/platform/architecture and source/compiled execution mode. This is runtime context, not an exact signed collector origin or preserved host Node binary. Keep the chosen source/build artifacts separately; an opaque source ZIP is not automatically proven equivalent to a recorded build. Finalized 1.145.0 remains immutable, while this code remains Unreleased.

## Image export and archive checks

For `docker-save`, the operator's explicitly selected context exports the observed **immutable local image ID** through the fixed `docker image save` command into an exclusively created file. Streamed stdout is bounded, hashed and written with backpressure, then synced. Before/after image observations verify immutable identity/platform/layer consistency. Repository names/digests can change independently and remain separate evidence. No pull, tag, load, container exec/start/stop/removal or retry is performed. Docker's [save reference](https://docs.docker.com/reference/cli/docker/image/save/) documents this archive interface.

For supplied archives, the exact source archive pin is enforced during copying and again by offline inspection. The outer uncompressed TAR is streamed without extraction. Supported Docker manifests or a single-image OCI layout must bind the configuration digest to the expected image ID, platform and ordered uncompressed layer DiffIDs. Referenced content/layers and SHA-256-addressed blobs are checked. The [OCI configuration](https://github.com/opencontainers/image-spec/blob/v1.1.1/config.md) and [image-layout specification](https://github.com/opencontainers/image-spec/blob/v1.1.1/image-layout.md) define the relevant content relationships; source implementation is not runtime conformance evidence.

The reader supports ordinary USTAR with bounded local PAX and plain/gzip layers. It refuses links, unsafe/duplicate paths, truncated/invalid streams, mismatched content, unsupported extensions/compression and extra image platforms. OCI-only layouts resolve a bounded single-descriptor index chain. In hybrid archives the Docker manifest binding is used; auxiliary OCI descriptors are not a claim of load-ready OCI compatibility. Outer gzip-compressed archives, GNU-specific layouts, zstd, multi-image/platform archives and daemon-version compatibility remain explicit unsupported/unverified boundaries. Select/export compatible material explicitly; the tool does not silently drop extra platforms or rewrite an archive.

## Limits, failures and remaining handoff

The standard complete output is bounded to **64 GiB**, including written metadata. Files/images allow at most **8 GiB** each, with 14,000 files, 8,192 directories, 768-character paths and 48 path levels. Standard metadata allows 8 MiB and requests 256 KiB. Configuration allows 4 MiB/file; profile assets allow 32 MiB per profile, eight profiles and 64 assets each. Standard snapshot bounds remain 512 MiB/file and 2 GiB payload. The [explicit research policy](installation-capacity.md) raises inventory/metadata/data bounds while retaining the 64 GiB aggregate and per-object limits. The aggregate remaining allowance is applied before copying/writing/exporting, rather than detected only after a file finishes.

Image export and image inspection each have five-minute cooperative deadlines; image decompression is bounded to 8 GiB and metadata parsing to fixed depth/count/byte limits. Creation has a one-hour cooperative deadline. Cancellation stops the owned Docker CLI process and waits for closure; escalation terminates that owned reader if necessary. It does not terminate a service/container/API. Filesystem operations request private directory/file modes 0700/0600 with exclusive creation and file sync; inherited Windows ACLs still need institutional protection.

Failure exits 1 and leaves the attempted output for diagnosis. It never retries, overwrites, merges or removes partial artifacts. A missing final manifest/checksum, mismatching inventory or residue outside the expected file set is incomplete evidence. Keep it and choose another new output. Sequential filesystem/Docker reads are not atomic, do not fence privileged external writers and do not establish power-loss durability, anonymity, signatures or tamper-resistant custody.

The manifest preserves deployment observation gaps, unconfirmed configuration, unavailable image selections, uncovered mount references and explicitly unpreserved external dependencies. Even an empty gap list does not discover unselected services/credentials or prove actual mounted contents match the operator's references. The separate source-implemented [new-directory preparation](installation-materialization.md) now maps selected configuration/profile bytes and reuses native API-data restoration, retaining originals and pre-start receipts; these new commands remain unexecuted. Further work must load the selected image artifacts explicitly, resolve runnable configuration, preserve/restore external systems, then collect fresh observations and execute recovery/portal verification. No such installation change has been performed here.
