# Explicit Docker candidate replacement

**Unreleased, 30 October 2026. Implementation connected; runtime verification deferred to 23–30 November.** The request template and commands below have not been executed. This is a same-declared-version replacement path without data transformation; the declared version does not establish equal source/build bytes or prove upgrade compatibility.

The workflow joins [complete stopped-container API-data capture](container-data-snapshots.md), [separate installation preparation](installation-materialization.md), [explicit runtime configuration](installation-runtime.md) and the existing [strict first startup](deployment-startup.md). It preserves the predecessor and starts one independently prepared candidate under a different Compose project on the same explicitly selected daemon. Native installations use the separate [foreground replacement controller](native-replacement.md).

The separate [stable Node frontend gateway](frontend-gateway.md) now supplies an explicit maintenance/HTTP-drain/activation path around named frontend slots. Use its actual maintenance adoption/drain status before separately stopping the original API/worker project, and independently verify the candidate before activation. Routing history does not replace application/external-writer drain, data compatibility or this controller's original capture/restoration checks. All new gateway and replacement behavior remains unexecuted.

## Prepare and select

For an explicitly connected maintenance-to-activation workflow, use the separate [two-phase Docker coordinator](deployment-cutover.md). It binds the gateway's actual maintenance state before this normal replacement, then reobserves selected services and the public frontend build before independently requesting routing activation. It adds no implicit preparation, migration, rollback or change to the original first-start checks. New integrated behavior is source-connected and unexecuted.

1. Complete and retain an explicit stop of the whole predecessor project, including an independently managed monitor if selected. Confirm API/maintenance/external writers stopped and exclusive project control. Preserve the exact lifecycle attempt/result pins.
2. Capture that exact stopped API container with the existing two-stream workflow. Retain the complete capture and its attempt/result pins. Its normalized snapshot identifies the actual selected file bytes and directories.
3. Prepare a new installation from a preservation that selects **that exact snapshot ID and manifest hash** and the candidate's separately captured images/configuration. Render a new runtime with a **different project name**, same context/daemon, separate runtime/installation roots and `api-data` mounted writable at `/app/data`. Its original first-start verifier must still pass. Retained image/build evidence for each selected SODPUB component must declare the current version and Docker mode.
4. Author a normal candidate startup request. Its actor/rationale must match the replacement request. Copy [the replacement template](../../examples/deployment/replacement-request.json), replace every placeholder, generate a real UUID and retain the exact resulting request hash. Paths resolve from each original request's own directory, never from a later evidence copy.

External PostgreSQL/Neo4j/broker/object-storage/portal contents are **operator-reviewed and not preserved/restored by this operation**. Explicitly review credentials, dependency configuration and any intentionally reused external state before acknowledging the request. A stopped old service does not freeze a shared external database. The routing switch is a later explicit operator action.

```sh
node services/api/dist/manageDeploymentReplacement.js start --request PRIVATE_REQUEST.json --request-sha256 ACTUAL_REQUEST_SHA256 --output data/new-docker-replacement
```

## Admission and possible effects

The controller verifies the complete original capture and payload; the candidate's ordinary materialization/runtime/restoration checks remain strict. Candidate data must preserve **every old file byte and directory**, including earlier restoration history, plus exactly the independently verified new restoration receipt. No arbitrary filtering or data rewriting is performed. Known old bind-path overlaps and explicit reuse of the old API-data volume are refused. Physical aliases across Docker Desktop, remote hosts, bind mounts or storage providers are not proven absent; operator isolation and stopped-writer declarations remain necessary. Other external state may intentionally be shared and is not asserted immutable.

Retain a private copy of the capture history and one complete ordinary snapshot; the capture's extra staging tree is not duplicated. Save the selected candidate request/runtime/materialization/restoration/data inventory/build observations and controller software identity. The controller then observes the exact old stopped project around one new complete archive stream. Its project/resources/API/environment/build/mount identity and file inventory must match the selected capture.

The normal startup controller performs its existing native Compose/image preflight and confirms an empty candidate project. A trusted callback rechecks the original and retained origin, selected candidate and complete restored data, request/controller identity and a second fresh bracketed old-container stream. It writes a parent possible-effect boundary bound to the exact child startup attempt. The ordinary startup controller subsequently repeats its strict runtime/recipe/request/daemon/empty-project checks, writes its own command boundary and invokes the existing no-build/no-pull/no-recreate `up` once.

`candidate-started-observed` requires the normal child to confirm its command and selected services. It does **not** mean traffic switched, every external service is restored, publication succeeded or the old project can be deleted. `incomplete` distinguishes `not-requested`, `possible` and `command-completed`; a timeout or lost journal is not proof that Docker undid the operation. There is no automatic retry, `down`, deletion, old-container recreation, restart, rollback, ownership recovery or routing change. Keep all data and project evidence on failure and collect current observations with the existing child startup observer before an explicit next action.

## Private history and inspection

```sh
node services/api/dist/manageDeploymentReplacement.js inspect --directory data/new-docker-replacement --attempt-sha256 ACTUAL_ATTEMPT_SHA256 --result-sha256 ACTUAL_RESULT_SHA256
```

Inspection checks local selected bytes only. It rehashes the retained original snapshot payload and verifies copied stop/capture history, software, candidate data inventory/restoration bindings, initial/final observation streams and the ordinary child startup history. It does not reopen original paths, compare the now-running candidate's data, query a daemon or act on ownership/processes. Without a result pin, a present result is explicitly unpinned. A genuinely absent result gives only request/attempt/controller scope; malformed evidence remains an error. Unreferenced partial files are not promoted to a verified result.

| Private path | Content |
|---|---|
| `replacement-request.json`, `replacement-attempt.json`, `controller-software.json` | Exact request/base/canonical paths, parent identity and observed controller software |
| `origin/` | Copied complete source history/observations and one checked snapshot; no staging copy |
| `candidate/` | Original selected input/manifests, build observation, restoration receipt and full before-start data inventory |
| `checks/initial/`, `checks/final/` | Separate bracketed current stopped-project observations and archive inventories |
| `replacement-admission.json`, `replacement-boundary.json`, `child.json` | Bound admission, conservative possible-effect boundary and fixed child attempt |
| `run/` | Ordinary independent startup journal; later normal stop/resume uses its attempt pin |
| `replacement-result.json`, checksum | Exact parent state, effect and selected child result pin |

Requests are bounded to 64 KiB, parent records to 256 KiB and controller software to 1 MiB. Standard data/snapshot inventories remain bounded to 8 MiB and materialization metadata to 32 MiB, including the original 2 GiB snapshot payload. The research policy below extends those selected data bounds. New observations are serialized; no unbounded archive/file buffer is introduced. Admission has a cooperative four-hour deadline; owned Docker clients retain their actual-close cancellation rules. This is not a filesystem quota or OS-level writer fence.

## Capacity

The existing request/CLI format remains. The pinned capture determines the origin policy; the independently checked child installation determines the candidate policy. A research candidate may be explicitly selected for a standard origin. A research origin cannot silently move to a standard candidate. Original capture/receipt revisions retain their own policy, while candidate data revisions bind the selected candidate policy.

Research admission uses `sodpub-deployment-replacement-admission-2` with `capacity: research`; current-content checks use version 2 when their origin is research. Original request/attempt/result/boundary formats and startup/lifecycle behavior remain. Exact continuity still requires every old file and history receipt unchanged plus the single checked new restoration receipt. Metadata/header/pin/profile/receipt checks apply before startup; they are repeated at the existing pre-write boundary.

Research origins retain complete snapshot payloads up to **100,000 files / 32 GiB**, original pass metadata up to **128 MiB** and ordinary snapshot manifests up to **64 MiB**. Candidate materialization headers allow **256 MiB** and candidate data metadata **128 MiB**. Stopped candidate observation uses the bounded research receipt-overhead envelope; exact replacement continuity independently rejects arbitrary extras. Original per-file/path/capture limits remain.

Local result and admission-prefix readers use the same bounds and do not reopen original data/daemon locations. Retained research `checks/` history permits **128 MiB/file / 1 GiB total** while retaining 1,024 files, 256 directories and the original path/depth/listing limits. That policy is selected only for research replacement checks and their adoption copies; ordinary capture/source/run histories keep their original bounds. Candidate metadata copies use the checked admission policy, including during retained activation-history copying.

The extra retained origin snapshot can require another **32 GiB** beyond the original capture and prepared candidate. Complete JSON metadata, memory/disk availability and cooperative deadlines remain independent constraints. Higher-level maintenance workflows retain their documented capture/configuration bounds. Existing-container stop/resume acts on pinned container identities and observed state; it does not inventory API files or impose a separate data-capacity profile. These source changes have compiled; new Docker, continuity, interruption, adoption and recovery acceptance remains scheduled for **23–30 November 2026**.

Artifacts are private, potentially including credentials, data rows and identifying paths. POSIX modes do not configure Windows/institutional ACLs or establish signed custody, power-loss durability or atomic cutover. Actual Docker/volume/bind/provider acceptance, whole restore/start/stop/resume, failure/cancellation/alias cases, routing and external-service recovery remain final-window obligations. Cross-version migrations and automated external coordination remain open technical work.
