# Stop and resume bound existing containers

Stop/resume operates on pinned existing container identities, dependencies and observed state; it does not inventory the API payload or select a data-capacity profile. Complete data preservation and file continuity belong to the separate capture/replacement procedures, including their explicit research policies and documented limits.

The separate [stopped-container API-data capture workflow](container-data-snapshots.md) now consumes a pinned complete stop result and exact API ID, reobserves the stopped project and preserves API file content through bounded archive reads. Its new operations remain unexecuted. Stop/resume does not itself create a backup or activate a replacement project.

Unreleased after finalized **1.145.0**. An operator-only Node workflow now extends [controlled first startup](deployment-startup.md) with dependency-ordered stop/resume of **explicit existing container IDs**, per-service possible-effect/result records, offline inspection and separate current observation. It reuses the existing [deployment collector](deployment-observations.md). **The agent has not executed these new lifecycle functions, new observation/output guards, project/native queries, fixtures or Docker scenarios.** See the [implementation record](../research/deployment-lifecycle-implementation-2026-10-25.md).

This is source implementation/compilation, not verified operational recovery. Native behavior, permissions, health, cancellation/interruption and actual portal/data conditions remain in the agreed 23–30 November verification window. No new Docker action was run here.

## Explicit scope and preconditions

Use Node.js 22 or later with the trusted compiled working tree and configured Docker CLI/context. Select the original startup journal by exact attempt pin and list **all** its services with exact full existing container IDs in the [editable request](../../examples/deployment/lifecycle-request.json). Obtain actual IDs from an explicit current observation/operator tooling; replace every placeholder. Paths resolve relative to the live request file.

Choose `action: "stop"` or `"resume"`, explicit actor/rationale, a 30–900 second per-phase deadline and `leaveMonitorUnchanged`. The CLI subcommand must match the pinned action. A true monitor flag excludes that service from mutation; it does not start a missing monitor or prove that a retained one is healthy. Successfully completed one-shot dependencies remain unmodified and must still be observed exited with code zero. They are not rerun during resume.

The operator must confirm:

- **Exclusive project writing:** no competing administrator, updater, maintenance job or supervisor may change these containers/resources during the action window. This is a declaration, not a distributed lock or daemon-writer fence.
- **Stopped external API/maintenance processes sharing these data:** other API instances/watchers/maintenance processes outside the bound containers must not use the selected API data. The selected containers themselves may be running for stop. Unrelated installations with separate data need not be stopped.

The workflow checks the original pinned startup inputs, retains the parent attempt/runtime request/recipe bytes privately, then collects a fresh selected-project snapshot before any container action. Expected labels, immutable image/platform/ordered layers, exact IDs, daemon and project resource sets must agree. Missing/duplicate/replaced/unavailable/unstable identities refuse the action. Existing missing build metadata stays separate from identity/availability. Current snapshots do not attest loaded code, effective private environment, volume contents or uncooperative external writers.

## Commands and phases

These examples would change services and were **not executed**:

```powershell
$lifecycleRequestPin = (Get-FileHash -LiteralPath data/lifecycle-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageDeploymentLifecycle.js stop --request data/lifecycle-request.json --request-sha256 $lifecycleRequestPin --output data/deployment-stop-2026-11-23 --exclusive-project-writer true --external-api-processes-stopped true
```

For resume, create a separate private request with `action: "resume"`, current exact bindings and an appropriate rationale. Retain the original stop journal and use a new output directory:

```powershell
$resumeRequestPin = (Get-FileHash -LiteralPath data/resume-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageDeploymentLifecycle.js resume --request data/resume-request.json --request-sha256 $resumeRequestPin --output data/deployment-resume-2026-11-24 --exclusive-project-writer true --external-api-processes-stopped true
```

Outputs must be new, disjoint from the request/source journal and runtime bind sources. Runtime mount paths are used only for lexical output exclusion; the observer does not open those saved data paths. Dollar escaping is undone once for this exclusion. Existing path/link/ownership protections still apply, but no claim/barrier is removed. A journal must not pollute cleanly stopped data merely because their ownership marker is absent.

The fixed-ID attempt and **attempt SHA-256** are written before native lifecycle calls. Each native call gets a synced `steps/<index>-start.json` possible-effect boundary. Row/end/final records retain the exact binding, before/after daemon responses, CLI outcome and original gaps. A later failure stops the loop; unfinished services remain explicitly unattempted. No automatic rollback, deletion, second call, pause/unpause, ownership recovery, image operation or recreation follows an uncertain outcome.

### Stop

Declared service dependencies determine reverse order. Independent ready vertices use stable role/name ordering: dependencies precede API, worker, frontend and monitor during startup order, then stop reverses that order. Explicit dependencies take precedence. The retained monitor and completed one-shot services are skipped. Already confirmed stopped services are recorded without another stop call.

The native command is fixed to `docker --context CONTEXT container stop --timeout -1 FULL_CONTAINER_ID`. Docker documents that [timeout -1 waits without a daemon kill deadline](https://docs.docker.com/reference/cli/docker/container/stop/); the container's configured stop signal still applies. The workflow does not request SIGKILL against a container. **This is not a guarantee of application-level graceful completion:** a service can exit unsuccessfully, enforce its own deadline, be stopped by another actor or fail independently.

The owned CLI has a bounded deadline. Cancellation/expiry terminates and awaits only that client, escalating against the client if necessary; a previously issued daemon stop may still take effect later. No successful stop/absence is inferred from client termination. API stop requires an observed zero exit for this workflow's completed scope; a nonzero/unknown API exit leaves it incomplete and prevents proceeding through further stop dependencies. Even zero exit is not a proof that every data ownership file was released.

### Resume

The native command is fixed to `docker --context CONTEXT container start FULL_CONTAINER_ID`, using the [existing stopped container](https://docs.docker.com/reference/cli/docker/container/start/). It does not run Compose up, create a replacement, change configuration, build/pull/load an image or replay a completed one-shot dependency. Dependency conditions are checked before each start; the current exact container/daemon/resource binding is checked again before its write boundary.

Forward dependency order applies. Already running/healthy targets are observed and skipped. Paused/restarting/dead or running-but-unready targets require separate operator inspection instead of an automatic restart. The workflow observes each acted service until its declared running/health scope is satisfied or its readiness deadline is reached. No healthcheck means only running state, not application/HTTP correctness.

Existing API ownership/barrier and startup recovery rules remain authoritative. Resume does not clear stale claims, repair data, restore a snapshot or rerun a before-first-start verifier on used data. A native start command can succeed while the API then refuses startup due to retained ownership; current observation must keep that failure visible. Follow the existing [offline ownership recovery](api-data-ownership.md) only after its real quiescence requirements are established. Service applications retain their own ordinary startup behavior; this orchestration does not establish that arbitrary external services avoid business-level replay.

## Row and final outcomes

| State | Scope |
|---|---|
| `kept` | Explicitly excluded monitor/completed dependency; this workflow sent no native action. |
| `already-desired` | Exact bound container was observed in the declared desired scope; no native action. |
| `command-confirmed` | Successful owned CLI completion plus the required observed target state. |
| `effect-unconfirmed` | Write boundary crossed but completion/state/end evidence was not fully established; native effects may remain. |
| `not-attempted` | No native action boundary for this row; it may still have an observation/error. |

Final `stopped-observed`/`resumed-observed` requires complete phase records and a separate current snapshot for the selected exact IDs/resources. It does not establish data release, full data recovery, real portal availability or production readiness. Any unavailable/changed/unconfirmed scope remains `incomplete`. Explicit native container restart policies still retain their daemon semantics; the orchestrator does not change them.

Stop/resume exits 0 for its completed selected scope, 2 for a retained incomplete result and 1 when a valid result could not be finalized. No implicit retry follows an exit code. Inspect previous unknown effects before a fresh explicit request; declarations/pins do not fence a delayed daemon operation from an earlier lost response.

## Offline inspection and current observation

```sh
node services/api/dist/manageDeploymentLifecycle.js inspect --directory data/deployment-stop-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --result-sha256 LOWERCASE_RESULT_SHA256
node services/api/dist/manageDeploymentLifecycle.js observe --directory data/deployment-stop-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --output data/deployment-stop-current-2026-11-24
```

Inspection checks retained request/parent/runtime/recipe/before snapshot, step and final dependencies without opening saved external paths or querying Docker. Omit the final pin only when it is unavailable: present results stay explicitly unpinned, while a truly absent final result stays unknown. Malformed/unreadable records are not treated as absence. Completed claims require their retained phase/capture evidence.

Current observation writes an independent new receipt/capture. It does not send stop/start, call an API-data verifier, remove claims, infer a historical success or change the earlier result. It can use the selected retained parent inputs even when the original startup-journal location is unavailable. The original whole startup journal remains separate referenced evidence, selected by its retained attempt pin; it is not silently duplicated in full. Present target state does not prove a previous lost command completed successfully.

## Private layout and remaining verification

| Path | Meaning |
|---|---|
| `request.json`, `attempt.json`, `attempt.sha256` | Exact current request and fixed lifecycle plan, actor/deadlines/order/context/pins. |
| `parent/attempt.json`, `parent/runtime-request.json`, `parent/compose.json`, `parent/empty.env` | Exact selected parent inputs, used as private data and fixed recipe references. |
| `before/` | Fresh existing-collector selected-project snapshot and byte proofs. |
| `steps/<index>-start.json`, `steps/<index>-end.json` | Synced native intent and observed row outcome; skipped rows have only an end record. |
| `after/` | Separate post-action project/container/image/build/mount observation. |
| `result.json`, `result.sha256` | Historical final outcome bound to retained phases. |

Independent observations retain a `current/` snapshot plus their own root observation/checksum. All files remain private: retained runtime inputs and native artifacts can contain credentials or sensitive/scientific data. Limits are 16 services, 256 KiB request, 4 MiB metadata and 64 KiB per native output channel. Each native call and readiness wait has its own 30–900 second bound; the operation has a one-hour cooperative scope. Existing collector/projection limits apply. These bounds are not throughput or full-selection completion guarantees.

Native compatibility, infinite-stop/cancellation semantics, dependency order, one-shot exclusions, monitoring continuity, state changes, stale claims, permissions, interruption/partial records, secret handling and actual API/worker/infrastructure/portal behavior still require execution evidence. File modes/sync are not secure Windows ACLs, atomic multi-service commitment, power-loss durability or privileged-writer fencing. Upgrade/replacement workflows and external-system restoration remain further operational work; stop/resume of existing containers does not implement them. This increment remains Unreleased after immutable finalized 1.145.0.
