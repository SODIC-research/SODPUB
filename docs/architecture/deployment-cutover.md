# Two-phase Docker maintenance and cutover

**Unreleased, 30 October 2026. Implementation connected; every new coordinator/guard/reader/CLI/HTTP/Docker/example path remains unexecuted.** Final-window verification remains 23–30 November. This is a same-declared-version workflow without data transformation, institutional endpoint attestation or external-service restoration.

The coordinator joins the [stable frontend gateway](frontend-gateway.md), [existing-container stop](deployment-lifecycle.md), [stopped-container data preservation](container-data-snapshots.md) and [strict separate-candidate startup](deployment-replacement.md). It deliberately has two phases: first freeze and preserve the old installation; then prepare a candidate from those exact data before separately requesting its startup and routing activation. It does not pretend that arbitrary credentials, dependency configurations or data migrations can be inferred automatically.

## Phase 1: stop and preserve

Prepare a complete normal **stop** request for the old startup journal and exact full container IDs. Include all selected services; `leaveMonitorUnchanged` must be false. External API/maintenance processes and writers sharing those data must already be stopped. The old gateway selection must currently serve the explicitly named predecessor slot. Retain the gateway's actual config/head pins and exclusive routing/project control.

Copy [the freeze template](../../examples/deployment/cutover-freeze.json), replace every placeholder and create a fresh phase UUID. Match its actor/reason to the selected stop request. Retain the exact finalized request hash:

```sh
node services/api/dist/manageDeploymentCutover.js freeze --request PRIVATE_FREEZE.json --request-sha256 ACTUAL_REQUEST_SHA256 --output data/new-freeze
```

The coordinator:

1. Checks the selected original startup/bind exclusions, exact gateway policy/head, unused change identity, complete current routing history and a live serving-process observation.
2. Retains a possible-effect intent before committing gateway maintenance. Waits within the explicit deadline for adoption of that exact maintenance head and HTTP drain, then checks it again at the ordinary stop controller's attempt boundary.
3. Runs the existing exact-ID stop once, preserving its own normal service order, deadlines, ownership/drain and uncertainty behavior. No container is deleted/recreated or restarted automatically.
4. After confirmed stop and another gateway observation, runs the existing two-stream stopped-container data capture into `capture/`. It preserves actual source/stop/controller identities, original file bytes and the ordinary owned private-copy snapshot.
5. Rechecks original request/controller software and the still-held maintenance selection, retains the gateway history and seals `frozen` only when the complete eight-stage chain is present.

`frozen` is a historical confirmed stage, not a promise that some other writer cannot change the installation later. The full stop/capture and external-writer declarations keep their original scopes. A failure retains all parent/child output and never rolls routing or data backwards automatically.

## Prepare the candidate separately

Use **this freeze's exact `capture/` snapshot** for existing installation-input preservation and separate materialization/restoration. Prepare the current intended images/configuration and a new runtime/project through the strict ordinary workflows. Build/restore/configure the candidate without starting it. Choose a different project on the same selected daemon and an explicitly reviewed gateway target slot. Set the candidate API's `SODPUB_PUBLIC_BASE_URL` to the gateway's stable public origin.

Author a normal replacement request pointing to this freeze's `capture/` directory and exact attempt/result pins; author its ordinary startup request as well. The activation, replacement and startup actor/reason fields must agree. Original preparation reasons remain independent. Retain every actual byte/hash binding. The new candidate must preserve every old API file/directory plus one independently verified restoration receipt; no filtering or unreviewed data conversion is allowed.

## Phase 2: start and explicitly activate

Copy [the activation template](../../examples/deployment/cutover-activate.json). Generate a **different fresh UUID**, select the complete frozen parent, its actual maintained gateway head, and the prepared replacement request/target. Reusing an earlier routing change identity or accepting a pending competing gateway reservation is refused before effects.

```sh
node services/api/dist/manageDeploymentCutover.js activate --request PRIVATE_ACTIVATION.json --request-sha256 ACTUAL_REQUEST_SHA256 --output data/new-activation
```

The coordinator verifies and retains an independent complete frozen parent, including its selected snapshot payload. It requires the live gateway still to hold that exact maintenance head with no active gateway requests. The prepared replacement must refer to the selected freeze capture and match the stable public-base policy.

The existing replacement coordinator performs its normal complete original/candidate/data/source checks. A trusted admission callback rechecks actual gateway maintenance and original parent request/controller identity before the normal Docker first-start boundary; all ordinary runtime/recipe/request/daemon/empty-project checks still run afterwards. A successful child start is then followed by a fresh selected-project observation. Its retained inspection recomputes the same service/image/state/project result as ordinary startup; it does not trust a summary boolean alone.

Before routing is changed, one bounded unauthenticated GET fetches exactly `/sodpub-build.json` from the explicit target frontend origin, with no credentials, redirect following or retry. The complete JSON build summary must equal the currently observed frontend's Docker build summary and have its internally consistent identity hash. This compares publicly declared build bytes; it does **not** cryptographically prove that the URL belongs to that exact container, that its API forwarding is correct or that external dependencies/portals are ready. The operator must review endpoint/network ownership and full candidate behavior separately.

Only then does the coordinator retain an activation intent and invoke the gateway's ordinary live authenticated maintenance/drain admission. It waits for observed adoption of the exact new head/target and retains the actual gateway history/status. `activated-observed` means those selected local Docker and gateway/public-build observations succeeded at that time. It is not a migration, a scientific effectiveness result or lasting availability guarantee.

## Partial effects and evidence

The separate [activation adoption workflow](activation-adoption.md) now binds original first-start admission and fresh explicitly selected current containers when activation was interrupted after a possible start. It never repeats restoration/start or treats changed active data as unchanged restoration input. New activation, exact original-intent completion and read-only already-active observation are separate operator choices. All new paths remain unexecuted; whole interruption/recovery acceptance is still open.

The separate [version-2 freeze continuation](freeze-continuation.md) now provides local prefix selection and an explicit new-controller path when the expected maintenance route is still held after an interrupted freeze. It keeps version-1 fresh-freeze admission strict, preserves immediate old control metadata and uses a new normal stop plus fresh capture. It does not adopt an already-started candidate or confirm the old failed attempt. All new continuation/preview behavior remains source-connected and unexecuted.

Before the first externally meaningful request, the parent records an intent and conservative possible effects. A stop/capture/start/activation child can outlive a lost response. An incomplete parent never establishes that no action happened. **After an activation request or commit, the new route may already be active even if the last confirmation fails.** Inspect current gateway, deployment and child history before any next action; never assume maintenance, safe rollback or unchanged new data from the error alone. Background work may change the new installation or external services before public activation. No automatic retry, rollback, reset, claim recovery, routing fallback or data deletion is added.

Local inspection uses no daemon, gateway, original path or ownership command:

```sh
node services/api/dist/manageDeploymentCutover.js inspect --directory data/new-freeze --attempt-sha256 ACTUAL_ATTEMPT_SHA256 --result-sha256 ACTUAL_RESULT_SHA256
node services/api/dist/manageDeploymentCutover.js inspect --directory data/new-activation --attempt-sha256 ACTUAL_ATTEMPT_SHA256 --result-sha256 ACTUAL_RESULT_SHA256
```

The inspector validates the selected ordered hash-linked stage prefix, request/controller/policy bytes, referenced actual gateway statuses/history, complete stop/capture/snapshot payloads, replacement/startup lineage, reconstructed selected-service observations and retained public frontend build. Activation contains an independent selected frozen-parent copy, so those checks do not follow its embedded original paths. Missing final results remain request/attempt/controller/configuration scope only; present unpinned results are explicit. Unreferenced partial child files are not promoted into a verified completed prefix. Metadata hashes and operator names are not signatures or verified institutional identities.

| Private path | Scope |
|---|---|
| `cutover-request.json`, `cutover-attempt.json`, `controller-software.json`, `gateway-config.json` | Original request/base/path identities and observed controller/policy bytes |
| `steps/`, `cutover-result.json`, checksum | Ordered selected phase prefix, conservative effects and final state |
| `gateway-*.json`, `gateway/` | Separate actual status observations, generated change and original selected routing history |
| Freeze `stop/`, `capture/` | Ordinary independent stop/capture child journals and complete normalized snapshot |
| Activation `freeze/`, `replacement/`, `candidate-current/`, `frontend-body.json` | Independent selected frozen parent, strict replacement/current Docker observation and exact public response bytes |

All artifacts are private and may contain credentials, paths and personal/research data. Keep source/build/image/Node-runtime/configuration/secret/external-state preservation separately bound; the controller software observation does not attest loaded code, preserve installed dependencies or configure secure host ACLs.

Requests are bounded to 64 KiB, stage/result metadata to 256 KiB, public build/status responses to 64 KiB and gateway-adoption waiting to 10–300 seconds. The whole command has a cooperative four-hour budget; existing child deadlines, snapshot and history limits still apply. The original capture may retain 4 GiB of staging/snapshot payload. Activation deliberately retains up to **4 GiB additional snapshot payload** across its selected frozen-parent copy and normal replacement origin, besides prepared candidate data/images and original evidence. No hardlink/reflink or silent cleanup hides that storage cost. Disk, permissions, process/HTTP/Docker settlement and whole-flow interoperability remain final-window verification obligations.
