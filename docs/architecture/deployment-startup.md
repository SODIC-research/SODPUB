# Controlled first startup and uncertain outcomes

Unreleased after finalized **1.145.0**. An operator-only Node workflow now connects [explicit first-start Compose inputs](installation-runtime.md) to one controlled native startup attempt, pinned write-boundary/result records and separate current observation. It reuses the [deployment collector](deployment-observations.md) for actual container/image/build/state/port/mount evidence. **The new startup, inspector, observer, project probe and connected native workflow have not been executed by the agent.** See the [implementation record](../research/deployment-startup-implementation-2026-10-25.md).

The source implementation does not establish successful deployment. Tests, native format/Compose/Engine compatibility, interruption, actual health, host permissions and portal behavior remain in the agreed 23–30 November verification window. No new Docker command or scenario was run for this increment.

## Preconditions and request

Use Node.js 22 or later, the trusted compiled working tree and the operator's configured Docker CLI/Compose plugin. Prepare/import the selected original inputs/images and render the concrete runtime recipe first. Keep the selected target's API, watchers and maintenance commands stopped until startup. Confirm the runtime binds refer to the selected daemon's host, including any Docker Desktop integration. Stop other writers for this dedicated Compose project.

Adapt the [startup request](../../examples/deployment/startup-request.json): exact runtime directory/manifest pin, live runtime-request file/pin, actor/rationale and a 5–300 second native wait timeout. Request paths resolve relative to this live startup request file. Replace every placeholder and retain pins independently. The actor is an operator declaration, not a signature or authenticated account claim.

The workflow requires a **new/dedicated project namespace**. Bounded label-filtered container, network and volume listings must report no resources for that project before the mutation boundary. This is a sequential daemon response, not a global absence proof: unlabelled name conflicts, daemon filtering and uncooperative concurrent writers can remain. The explicit exclusive-writer declaration does not create a distributed lock. The orchestrator provides no existing-project adoption, rolling update, scaling or automatic second startup call. Explicit container restart policies in the runtime request still have their native daemon semantics; observations report restarting containers separately.

## Start once with private records

The following example **would create/start containers and change their mounted data**; it was not executed by the agent:

```powershell
$startupRequestPin = (Get-FileHash -LiteralPath data/startup-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageDeploymentStartup.js start --request data/startup-request.json --request-sha256 $startupRequestPin --output data/deployment-startup-2026-11-23 --all-processes-stopped true --local-bind-host true --exclusive-project-writer true
```

Output must be a new private directory disjoint from the selected request/runtime/prepared installation and explicit external host inputs. It is never overwritten, merged or automatically removed. The workflow:

1. Checks the entire pinned before-start target and live runtime request, then runs the existing native configuration/version/image preflight into a separate retained child directory. API-data verification can temporarily acquire/release its existing ownership metadata; this preflight is not entirely write-free filesystem inspection.
2. Copies the exact checked Compose/empty-environment bytes into the private journal. Original runtime files/configuration are not rewritten. The fixed command reads those pinned journal copies, with the selected runtime project directory and explicit absolute bind paths.
3. Records the fixed-ID attempt, original pins/gaps, operator/runtime context, selected images and expected service states. The first JSON output line reports its **attempt SHA-256 before any Docker startup call**. Preserve that pin separately.
4. Rechecks request/recipe/target, selected daemon and empty project responses. It syncs `write-start.json` before spawning the owned native CLI. This file is an intention/possible-effect boundary, not a successful-start receipt.
5. Invokes fixed `compose up --detach --no-build --pull never --no-recreate --wait --wait-timeout N`, with explicit context/project/directory/file/empty-environment arguments and inherited `COMPOSE_*` switches removed. See Docker's [up command](https://docs.docker.com/reference/cli/docker/compose/up/). There is no explicit cleanup, image load, tag, build, pull or second up invocation.
6. Awaits the actual owned CLI close, then attempts a separate selected-project observation when the outer operation is not cancelled. It reuses the existing collector rather than running a before-start data verifier against newly active data.
7. Writes a final result/checksum when possible, retaining the independent **result SHA-256** and original gaps. Partial files and unknown effects remain available; failure does not trigger rollback or removal.

Native wait/CLI limits do not guarantee that no daemon effects occur after a connection/response is lost. The owned CLI has the selected wait deadline plus 180 seconds; the full operation has a one-hour cooperative scope. stdout/stderr are bounded/discarded at 64 KiB per channel, so secrets/raw daemon errors are not copied into shared logs. Cancellation terminates/awaits only the owned CLI, escalating if needed. Compose's own signal handling can affect containers: the workflow does not promise that terminating its client leaves a project unchanged or rolls it back.

## Outcomes and actual scope

| Field/state | Meaning |
|---|---|
| `not-attempted` | This workflow did not cross its successful write-record/native-invocation boundary. A recorded incomplete preflight is not a deployment. |
| `command-completed` | The owned startup CLI closed successfully without the workflow observing interruption/output failure. This alone is not service availability. |
| `effect-unconfirmed` | The startup boundary was crossed but successful command completion was not established. Containers/networks/volumes/data effects may remain. |
| `started-observed` | CLI completion and the separate selected-service observation both satisfied their declared scopes. Original gaps, external content and portal behavior remain separate. |
| `incomplete` | One or more declared confirmation scopes are unavailable, changed, not ready or unconfirmed; no automatic retry follows. |

Availability means the expected single container per selected service/project, expected image configuration/platform/ordered layers, stable selected resource lists and daemon responses, and compatible observed states. Running services require running/nonpaused/nonrestarting/nondead/non-OOM states and either healthy or no configured healthcheck. **No healthcheck establishes only running state**, not HTTP/application correctness. Dependency services referenced with `service_completed_successfully` are assessed as exited with code zero; API/frontend/worker/monitor must remain running. Native handling of these one-shot dependencies remains unverified.

Build evidence is reported separately: absent/changed embedded records do not get silently promoted into confirmed build provenance or fabricated health failures. The retained collector keeps its own findings and source-agreement scope. Actual loaded code, effective private container environment, external contents, credentials, remote portal acceptance and complete installation recovery are not attested. A post-start state can change immediately after observation; this is not an atomic availability guarantee.

## Inspect retained history and observe current state

Offline inspection contacts no Docker service and opens no saved external request/source path:

```sh
node services/api/dist/manageDeploymentStartup.js inspect --directory data/deployment-startup-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --result-sha256 LOWERCASE_RESULT_SHA256
```

It checks the exact attempt/request/recipe/preflight proofs, final result/checksum, recorded write boundary and any retained post-start capture/summary bindings. Without an externally retained final pin, omit `--result-sha256`; a present result is explicitly unpinned, and a truly absent final result stays **no-final-result/unknown**. Malformed/unreadable evidence is not treated as absence. Attempt/result pins are byte-integrity selection, not signed origin/custody.

After an interrupted/unconfirmed attempt, collect a **new current read-only observation**:

```sh
node services/api/dist/manageDeploymentStartup.js observe --directory data/deployment-startup-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --output data/deployment-current-2026-11-24
```

This uses only the pinned journal's explicit context/project/image plan and fixed retained recipe files. It does not rerun pre-start snapshot/restoration checks, open the active API data directory, invoke up, modify containers, start a monitor or rewrite the old result. Current matching services do not retroactively prove a failed historical command completed successfully. Missing/unavailable/conflicting services and build evidence remain explicit.

Start exits 0 only for `started-observed`, 2 for a retained incomplete result and 1 when a valid result could not be finalized. Current observation exits 2 when selected services are unconfirmed. Offline inspection reports recorded integrity and pin status; it does not infer current availability.

## Journal layout and remaining handoff

The [Docker replacement coordinator](deployment-replacement.md) can supply a trusted before-write admission callback. This callback runs before the existing final runtime/recipe/request/daemon/empty-project checks and cannot skip them. It binds the separate parent's old-container content/restoration evidence to the exact normal child attempt. Ordinary startup requests, plan/result schemas and later stop/resume remain unchanged. All new replacement/callback behavior is source-connected and unexecuted.

| Path | Retained content |
|---|---|
| `request.json`, `attempt.json`, `attempt.sha256` | Private exact startup request and fixed before-call plan. Saved original file paths are data for inspection. |
| `runtime-request.json`, `runtime-manifest.json` | Exact selected original runtime input/receipt, checked by the attempt's pins; offline inspection never follows their saved external paths. |
| `compose.json`, `empty.env` | Exact pinned startup input copies, including literal environment credentials. |
| `preflight/` | Existing first-start native version/config/image check and response proofs. |
| `write-start.json` | Synced possible-effect boundary with exact attempt/recipe/daemon/empty-project binding. |
| `after/deployment-request.json`, `after/capture/` | Fixed explicit selection and existing deployment collector evidence. |
| `after/observation.json`, checksum | Current daemon/project/state summary with separate build scope and original gaps. |
| `result.json`, `result.sha256` | Historical command/observation outcomes bound to the attempt and actual retained phases. |

Separate observations use the same observation/capture layout in their own new output directory. Requests permit 256 KiB, journal metadata 4 MiB, selected services 16 and project listing rows 4,096 per resource kind within 2 MiB/query. Existing collector/image/preparation bounds still apply; an overlarge or unavailable selection is refused/retained incomplete, never silently truncated.

All outputs are private: runtime/native JSON and image/data evidence can contain credentials or personal/scientific data. File modes/sync do not establish secure Windows ACLs, power-loss durability, origin signatures or writer fencing. After actual verification, retain institutional host/secret/permission handling, operational stop/update/recovery procedures, external data restoration and real service/portal observations. None is replaced by a generated recipe, successful native wait or empty local gap list. The finalized 1.145.0 archive remains immutable; this source increment remains Unreleased.

The separate source-implemented [existing-container lifecycle workflow](deployment-lifecycle.md) now connects this journal to explicit stop/resume, dependency order, unchanged-monitor/one-shot handling and retained per-service/current outcomes. It does not recreate/update containers, recover claims or change first-start history. The shared observer now rejects output overlapping pinned runtime bind sources lexically, without opening those saved data paths. All new lifecycle/reuse/output-guard behavior remains unexecuted; actual drain, health, interruption and operational handoff still require verification.
