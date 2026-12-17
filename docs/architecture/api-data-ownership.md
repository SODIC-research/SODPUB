# API data directory ownership

**Later Unreleased computation children (6 November 2026):** [new managed initial work](initial-computation.md) runs in private Node children while the API retains its claim and job lock until actual child close. An abnormal API death can leave a child alive. Offline recovery, snapshots and another writer require all such children to be stopped as well as APIs, watchers, maintenance and restart policies. A closed port or missing API PID does not prove that writers have stopped. New process/recovery behavior remains unverified.

The API acquires an exclusive filesystem claim before initializing job recovery, post-processing, monitoring or audit writers. This enforces the existing **one cooperating API per data directory** operating model and is included in prepared version **1.145.0**. Release checks cover ordinary API recreation; a later [controlled-interruption verification](../research/execution-recovery-verification-2026-10-21.md) additionally checks live-owner refusal, exact offline recovery, background ownership loss and coordinated runtime shutdown on Windows and Linux. Power-loss durability, arbitrary interruption timing and distributed fencing remain unverified.

## Startup and normal shutdown

The later same-day [shared Node computation layer](semantic-computation.md) includes selected read-only RDF/SHACL calculations, including [locked official profile reconstruction/validation](official-computation.md), in separate children. Their parent handlers retain original domain locks and tracked lifetimes through actual child close and subsequent writes; initial execution keeps its own journal/control path. Shared code does not create another data owner or Docker service. Parent deadline/orphan and complete offline-stop requirements still apply. New shared/semantic process behavior remains unverified.

The later Unreleased [initial-execution quiescence](execution-quiescence.md) now asks active initial CSV computation to return at eligible checkpoints, after retained user-control checks. It publishes a queued continuation marker only after actual return/child close and retains distinct orderly-stop credits. If the run cannot publish its final shutdown state, executor close rejects and application cleanup retains ownership for inspection. Other producers/handlers keep their existing drains; deadline expiration remains unconfirmed shutdown. New lifecycle/recovery behavior remains unverified.

The Unreleased [offline snapshot tool](api-data-snapshots.md) also uses this claim for bounded maintenance, without starting an API. A failed restore keeps its ordinary claim and `.api-restore-in-progress.json`; updated startup refuses that barrier even if a claim was separately cleared. Ownership recovery never removes a restore barrier or makes incomplete data complete. Inspect it and restore into a new directory, as described in the snapshot guide.

`<dataDir>/.api-owner.json` identifies the claiming API instance with a random UUID, hostname/container name, PID, start time and source version. It contains no credential or absolute data path. Acquisition uses exclusive file creation under a short exclusive `.api-owner-maintenance.json` gate. A second cooperating API refuses startup while any owner claim is present, including a malformed claim. Configured volume aliases resolve to the same actual directory before acquisition. The API does not bypass ownership in local mode.

Normal startup never deletes or replaces an existing claim. Age, wall-clock time and PID observations do not authorize an automatic takeover. A maintenance gate may be retried briefly for up to approximately two seconds, but it is never stolen after a timeout. A gate left by an interrupted acquisition/release also requires inspection.

On SIGINT/SIGTERM, the HTTP listener stops accepting new connections and the runtime stops new domain handlers and queue dispatch. It waits for active initial/post-processing work, tracked asynchronous handlers, callback middleware such as uploads, monitoring persistence and final audit/statistics writes. Client disconnection alone does not establish that an asynchronous handler or multipart writer has stopped. The last step checks that the original claim bytes/instance still match and then releases ownership under the maintenance gate. Runtime cleanup is shared by normal shutdown and startup failures; uncertain cleanup retains the claim or gate for inspection.

The server allows **30 seconds** by default through `SODPUB_SHUTDOWN_TIMEOUT_MS` (integer 1,000–300,000 ms). Compose now grants **35 seconds** through `stop_grace_period`. Keep the server deadline shorter than the container grace period; increase both deliberately for longer local computations. The deadline remains active while shutdown is pending. A forced kill, power loss, unresolved callback or failed cleanup can leave a claim even when no API is running. It must not be treated as permission to start another writer automatically.

## Development watchers on Windows

A local source reload on 2026-10-22 showed that `tsx watch` can terminate its API child before the claim is released on Windows. A missing newly compiled core export during reload also caused the replacement child to fail. The watcher then refused startup because the original claim remained, correctly preserving the ownership boundary. Production build/type checks and normal runtime shutdown do not establish safe development-watcher restarts.

The Unreleased working tree replaces `tsx watch` with [a coordinated development starter](../operations/local-development.md#coordinated-development-start-and-stop). Both root `npm run dev` and the API workspace's existing `dev` command use it. A private version/session/request-bound IPC channel requests the same shutdown used by the ordinary API runtime. Replacement requires a clean acknowledgement **and actual zero-exit process termination**. Unexpected exit, an absent/wrong acknowledgement, watcher error, startup failure or elapsed drain deadline stops the development session with an error; it never removes a retained claim, invokes recovery or starts another writer. The root starter also closes its Vite child and refuses an occupied frontend port.

The direct children use hidden separate process groups. In the controlled Windows test, an attached child was killed when its parent exited; a separate child instead receives IPC disconnection and runs API drain/release. This is a tested process-disconnection path, not a guarantee against killing the complete tree, OS shutdown, power loss or a stuck runtime. Vite acknowledges awaited `server.close()` and then exits explicitly, as its own CLI does; the starter still requires the exit. API writers use their existing coordinated runtime cleanup and deadline.

For old source versions still using `tsx watch`, stop that installation's watcher before API/core edits or builds. If a forced stop already left a claim, stop all relevant API/watch/maintenance processes, inspect it and use the explicit offline recovery procedure below. Do not delete the claim by hand or add automatic stale-owner takeover. The migration from the old watcher used explicit stopped-process inspection and retained maintenance evidence; no dataset files were removed. See the [implementation and verification record](../research/development-reload-verification-2026-10-22.md).

## Runtime observations

Ordinary domain requests and an independent two-second timer check the unchanged claim file. A mismatch, missing/unreadable claim or unsafe file latches this API into `lost`. New domain handlers and queue dispatch stop; initialized writers are drained without pretending that already started effects were rolled back. The API does not reacquire a restored file automatically. Monitoring is closed as part of this stop so it does not continue as an independent file writer.

`GET /api/ops/data-ownership` remains an authenticated diagnostic for auditor or higher, even after domain requests are stopped. It reports this process's `held`, `closing`, `lost` or `released` state, its original owner record, last check and explicit limitations. `/health` returns 503 when this process no longer holds ownership and exposes only state/check/error, not host/PID. Authentication configuration/session observations remain available. Other domain routes, including machine-worker routes, return 503 after stopping. This observation describes the serving API, not a global registry of every process that could access the volume.

The service dashboard adds a named ownership probe and an independent bilingual ownership panel. The latter still reads the diagnostic if the general service snapshot becomes unavailable. It follows the dashboard's automatic/manual refresh choice and marks failed or older observations unconfirmed. It displays no action to remove a claim. A down API cannot serve its own status panel; use offline inspection in that case.

## Offline inspection and recovery

First stop **all API instances, their computation children and maintenance commands for this installation**, including development watchers or automatic restart policies. Keep job data, volumes and evidence in place. Recovery is an explicit offline action, not an HTTP endpoint or a startup script.

From the repository root, after compiling the API:

```powershell
node services/api/dist/manageDataOwnership.js inspect --data-dir ./data
```

Inspection reads bounded owner/maintenance files without creating anything. It reports their `absent`, `valid`, `invalid`, `unsafe`, `unavailable` or `oversized` state and a combined stable `revision`. Bounded invalid JSON can be retained for recovery; symlinks, oversized or inaccessible files need separate filesystem inspection and are not automatically removed. A present claim is not proof that its process is still alive, and inspection does not declare a claim stale by age.

If all relevant processes are stopped and the retained claim/gate needs removal, use the exact inspection revision and a new lowercase UUID v4:

```powershell
$sodpubRecoveryId = [guid]::NewGuid().ToString()
node services/api/dist/manageDataOwnership.js recover --data-dir ./data --revision "SHA256_FROM_INSPECTION" --recovery-id $sodpubRecoveryId --actor "Florian Hahn" --rationale "Inspected the interrupted shutdown; all API, computation-child and maintenance processes for this installation are stopped." --all-processes-stopped true
node services/api/dist/manageDataOwnership.js inspect --data-dir ./data
```

The command refuses changed inspection bytes and existing recovery IDs. On the same reported hostname, a possibly live/inaccessible PID also blocks recovery; PID reuse can therefore require further operator inspection. A missing PID or a different hostname/container is **not** proof that remote/container writers have stopped. The explicit offline precondition remains necessary. Run one maintenance command at a time and keep other processes stopped until inspection and recovery finish.

For the Compose data volume, use the same project name, files and overlays as the installation. The helper command overrides the API image command and starts no API server:

```powershell
docker compose stop api
docker compose run --rm --no-deps api node services/api/dist/manageDataOwnership.js inspect --data-dir /app/data
docker compose run --rm --no-deps api node services/api/dist/manageDataOwnership.js recover --data-dir /app/data --revision "SHA256_FROM_INSPECTION" --recovery-id "NEW_LOWERCASE_UUID_V4" --actor "Florian Hahn" --rationale "Inspected stopped API and retained claim after interruption." --all-processes-stopped true
docker compose run --rm --no-deps api node services/api/dist/manageDataOwnership.js inspect --data-dir /app/data
docker compose up -d api
```

Version 1.145.0 includes these commands; images built from older source may need rebuilding. The examples must use the actual installation's project and data volume. Controlled tests invoke inspection/recovery only against their own stopped fixtures. Clearing ownership does not mark jobs complete, approve metadata, repair domain files or replay post-processing. Once one API can start, the existing [initial execution recovery](durable-local-execution.md) and [post-processing interruption rules](local-post-processing.md) still apply.

## Retained maintenance evidence and limits

Before removing bounded retained files, recovery creates `<dataDir>/.api-owner-recoveries/<recoveryId>.json` with the exact owner/maintenance bytes encoded as base64, their inspection, asserted operator/rationale and `confirmedStopped=true`. It records `prepared` before effects, then `recovered` after claim removal. A crash or lost response can leave `prepared` or an ambiguous maintenance gate. Inspect the fixed recovery ID's receipt and current files before deciding on another action. There is no automatic replay or permanent request-id reconciliation for recovery commands.

Owner and maintenance reads are limited to **8 KiB each**, recovery receipts to **64 KiB**, and new recovery records to **200 directory entries**. Unknown entries, links or retained temporary files block new recovery creation rather than being deleted. Existing receipt contents are not independently reverified as a complete signed history on each command. There is no automatic purge or certified erasure. Receipts contain local process/host information and possibly malformed retained bytes; they remain operational files outside job packages and dataset archives. They do not authenticate the offline operator or change scientific provenance/approval evidence.

The maintenance gate serializes cooperating acquisition, normal release and recovery. Clearing a crash-left gate itself relies on the explicit offline precondition; this is not a general compare-and-swap primitive against active external administrators. Filesystem operators, older API binaries and unrelated tools can bypass the protocol. There is no distributed lease, network-filesystem fencing guarantee, externally anchored retention or cancellation of already started external effects. Use one API owner on a filesystem with ordinary exclusive-create/unlink semantics. Do not use this feature as multi-API deployment support. Controlled process-interruption tests do not establish power-loss durability or exhaustive filesystem/race behavior.

See the [implementation and verification record](../research/api-data-ownership-implementation-2026-10-20.md).
