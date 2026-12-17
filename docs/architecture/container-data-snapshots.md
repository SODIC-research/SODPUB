# API-data capture from a stopped Docker container

The [explicit container capacity extension](container-capacity.md) now adds research requests/evidence and larger complete stream/pass bounds, with selected ordinary snapshot normalization and local policy/revision inspection. Original version-1 procedures and standard bounds below remain. New runtime behavior remains unverified.

Unreleased source implementation, **30 October 2026**. New Docker/environment/archive/parser/capture/normalization/inspection/CLI/example behavior remains unexecuted. Functional, native, Docker, browser and recovery verification is deferred to **23–30 November**. Compilation is not evidence of a completed backup, successful restore or provider compatibility.

This connects a pinned [complete Docker stop lifecycle](deployment-lifecycle.md) to the ordinary [API-data snapshot and restoration format](api-data-snapshots.md). It addresses API data held by a stopped container, including Docker-managed storage where the operator does not have the same directly usable local path. It is a preservation building block for later Docker candidate replacement; it does **not** create or activate a replacement project.

The implementation uses fixed read-only Docker observations and `docker container cp FULL_ID:/app/data -`. Docker documents stopped-container copying and TAR output through stdout in its [container copy reference](https://docs.docker.com/reference/cli/docker/container/cp/). Some system/virtual/mounted resources are not supported by that provider operation. A refused or unsupported archive remains unconfirmed; there is no fallback to `exec`, container start, another directory or automatic ownership recovery.

## Preconditions and private request

1. Stop the complete selected installation through the existing controlled lifecycle. Select its exact attempt **and final result** hashes. The action must be `stop`, state `stopped-observed`, with `leaveMonitorUnchanged: false` and the full explicit container bindings. Merely retaining an old stop receipt does not establish current state.
2. Keep API/maintenance processes, automatic supervisors, competing project administrators and external data writers stopped throughout capture. The private request records these explicit operator declarations; there is no distributed writer fence or automatic process discovery.
3. Select the exact lowercase 64-character API container ID from that lifecycle. Current identity/project/image/build, zero API exit, mount, complete project resource set and engine observations must remain consistent. The API must expose exactly one explicit `SODPUB_DATA_DIR=/app/data`; its mounted directory must be writable bind/volume storage. No other environment values are retained by the additional private setting projection.
4. The captured API build must identify the **same SODPUB version** as the trusted capture tool, with Docker build evidence. Missing/changed/unavailable build/version evidence refuses capture rather than relabeling data. Cross-version migration remains separate.
5. Adapt the [request template](../../examples/deployment/container-data-snapshot-request.json). Replace every UUID/path/zero hash/operator placeholder. Relative paths resolve from the live request file; retain its original base. The output parent must exist, the output must be new and disjoint from selected history/request/old runtime bind paths, and existing/partial output is never reused.

After compiling the trusted tool, hash the exact private request and run:

```powershell
$containerDataRequestPin = (Get-FileHash -LiteralPath data/container-data-snapshot-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageContainerDataSnapshot.js capture --request data/container-data-snapshot-request.json --request-sha256 $containerDataRequestPin --output data/new-container-data-capture
```

This performs actual Docker reads when an operator invokes it. The example has not been executed by the agent. SIGINT/SIGTERM/SIGHUP or a broken output pipe requests cooperative cancellation. Only the owned Docker CLI client is terminated and awaited on cancellation/overflow; no container stop/kill/exec follows. A failed read or partial output is retained without retry or cleanup.

## Capture sequence and consistency

The exact request, controller software observation and bounded complete stop-journal namespace are preserved privately before the data reads. The source history is byte-checked after copying; original request/stop pins remain bound. Unlike a pointer-only record, later local inspection can verify the copied lifecycle prefix without reopening the old history directory.

Three fresh complete lifecycle observations bracket two full archive reads: **before**, **between** and **after**. Each requires the same selected stopped project, engine, exact API identity/mount and original build identity. A separate fixed environment projection confirms `/app/data`. The first archive pass streams file bytes into `captured-data`; the second computes a complete independent content inventory. Both must have a successful owned CLI close and matching complete files/directories/content revision. Raw TAR hashes are retained separately; timestamps or other ignored TAR metadata need not make raw archive bytes identical.

The archive reader accepts only regular files and directories below the one expected `data` root. It checks full TAR framing/checksums, UTF-8 names, canonical portable API paths, duplicate/case-conflicting names, parent/file collisions, declared lengths, zero padding and a complete bounded trailer. Links, special files, sparse/unknown representation-changing headers and unsupported PAX keys are refused. Root API ownership/maintenance/restore markers are not silently removed or ignored. An old stale claim therefore blocks this path and needs its own legitimate offline procedure.

Selected PAX path/size fields are handled explicitly. Ownership/time metadata and bounded UTF-8 user/group/xattr values may be read but are not applied, interpreted or retained as filesystem metadata. Source permission bits, ownership, ACLs/xattrs, special files and container runtime state are outside this **file-content/directory** backup format. No captured code is executed and no container application process is started.

After the two matching passes and final source checks, the existing offline snapshot producer acquires its ordinary cooperating ownership on the **new private staging copy** and produces `snapshot/manifest.json` plus `snapshot/files`. That producer rechecks complete staging bytes and payload output. Thus the version-1 snapshot's `cooperating-offline-owner` consistency applies to the actual private normalization source; it does not invent an ownership claim inside the Docker container. Container-origin consistency is recorded separately by the parent capture evidence. The normalizer allocates its own snapshot UUID, distinct from the capture operation ID.

Content comparison, source comparison, unassessed state and incomplete execution are separate. A differing second pass is retained as a differing observation and does not become a complete snapshot. The final software comparison is nullable when not reached. `captured` requires both complete matching passes, three matching source observations, confirmed unchanged observed controller software and a verified ordinary snapshot.

Two equal streams and stopped observations are **cooperating maintenance evidence**, not an atomic filesystem snapshot, digital signature, guarantee against privileged outside writers or proof of future availability. PostgreSQL, Neo4j, object storage, brokers, portals, credentials and other external state are not backed up by this operation.

## Output and later restore

```text
request.json / attempt.json       exact intent, original base, source pins
controller-software.json          observed API/core/lock/notices identity
history.json / source/            bounded complete original stop history
before/ / between/ / after/       fresh selected-project/setting observations
pass-1.json / pass-2.json          content inventories and raw archive facts
captured-data/                    original private file-content staging copy
snapshot/manifest.json / files/   ordinary API-data snapshot
result.json / result.sha256       bound complete or incomplete outcome
```

The ordinary snapshot can be selected by existing installation-input preservation, native/Docker materialization and verified restoration. Use its actual manifest hash and preserve the parent capture evidence as the container-origin chain. Restoring a bare snapshot establishes that snapshot's own scope; it does not independently prove current Docker identity or the parent maintenance declarations.

The controller software record observes API code, compiled core, package/lock/notices and Node/platform context. It does not preserve installed dependency bytes, interpreter binary/flags or external environment, or attest already loaded modules. Original images and deployment inputs keep their own separate preservation obligations.

## Local inspection and bounds

```sh
node services/api/dist/manageContainerDataSnapshot.js inspect --directory data/new-container-data-capture --attempt-sha256 ACTUAL_ATTEMPT_SHA256 --result-sha256 ACTUAL_RESULT_SHA256
```

Omit the result pin only for explicitly unpinned/partial inspection. A missing final result reports request/attempt scope only. A retained result checks original copied lifecycle history, controller software, claimed pass/phase prefixes and ordinary snapshot contents. It opens no daemon, old host path or application process and acquires no ownership. The extra staging copy and unreferenced partial files are not revalidated by this inspector; they do not silently become part of a complete claimed snapshot.

Per standard data inventory: **10,000 files**, **4,096 directories**, **512 MiB/file**, **2 GiB file bytes**, **32 path levels / 512 characters** and **8 MiB inventory/pass metadata**. The retained staging and normalized snapshot can require **4 GiB payload**, plus bounded histories/observations. TAR framing is bounded to 2 GiB + 32 MiB, 30,000 headers, 64 KiB per PAX header / 4 MiB PAX total, and 1 MiB trailing zero bytes. Data streams are processed with bounded chunks, not buffered in full.

Stop history is bounded to 1,024 files, 256 directories, 8 MiB/file and 128 MiB total bytes. The request is at most 64 KiB, parent metadata 256 KiB, controller software JSON 1 MiB, and the operation has a cooperative four-hour deadline. Existing collector/inspection limits also apply. These file/stream limits are not a fixed process heap or filesystem quota guarantee.

All artifacts, data rows, original history/configuration references and paths are **private and unredacted**. Created modes are not institutional ACL provisioning. Failed private-copy normalization can retain its ordinary staging claim; never remove that claim or incomplete output automatically. API data in the original container is never rewritten by this workflow.

Final-window verification must exercise real stopped Docker volumes/binds and daemon variants, full backup/restoration and later replacement lineage, old/incomplete/stale source states, software/environment/mount drift, TAR/PAX/truncation/path/link/limit cases, changed second streams, cancellation/overflow/client settlement, private permissions and failed normalization. Container data capture closes a preservation gap. The separate [Docker replacement coordinator](deployment-replacement.md) now connects the origin chain to exact restored data and ordinary candidate first startup in source. Actual activation/restoration acceptance, cross-version migration and complete external-service/portal recovery remain open.
