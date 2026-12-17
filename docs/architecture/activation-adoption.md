# Explicit adoption of an already-started Docker candidate

**Unreleased; implementation connected, new runtime paths unexecuted.** This operator workflow follows an interrupted [cutover activation](deployment-cutover.md). Functional, HTTP, Docker, interruption and recovery acceptance remains scheduled for 23–30 November 2026. Build/type checking does not establish that acceptance.

An activation error does not establish that the candidate is stopped or that maintenance is held. Startup or routing may have succeeded before its caller retained confirmation. Repeating restoration/first start can conflict with existing containers or later data. Adoption instead binds historical admission and fresh current observations. It never invokes restore, Compose up, container start/stop, image build/pull or ownership recovery. Ordinary first-start/replacement inspection stays strict.

## Explicit modes

| Mode | Required current routing | Action and successful historical result |
|---|---|---|
| `activate` | Original exact maintenance head, no pending reservations | A new actor/adoption-ID routing request; `activated-observed` |
| `finish-original` | Same maintenance head; only the next original sequence slot may be pending | Explicit completion of the complete original immutable request, preserving actor/time/bytes; `activated-observed` |
| `observe` | Explicit current head already serves the original selected candidate, no pending reservations | Current candidate/routing observation without writing gateway history; `selected-active-observed` |

There is no automatic mode choice or fallback. Original-intent completion requires the complete original `activation-intent` envelope and matching `gateway-change.json`. Differing/torn reservations remain barriers and are never overwritten/deleted. Unrelated routes/generations are refused. `observe` does not claim that the original unknown command completed or that the new controller activated routing.

## Select historical admission

Stop all previous cutover/replacement/startup controllers and independently inspect actual processes. Retained PIDs/files are not exit evidence or a distributed lease. Keep exclusive project/routing control and all unselected API/maintenance processes and external writers stopped. The selected candidate can continue writing its own data.

```sh
node services/api/dist/manageDeploymentCutover.js preview-activation --directory PRIVATE_OLD_ACTIVATION --attempt-sha256 ACTUAL_ATTEMPT_SHA256
```

Provide `--result-sha256` when independently available. Preview contacts no gateway/daemon and opens no current data. It validates/hashes complete retained snapshot payloads under existing bounds, and therefore can take time. It requires:

- Immediate original control metadata complete through `replacement-intent`, original request/software/configuration, consistent earlier envelopes, and the complete frozen parent. Only a final unconfirmed envelope/report can remain opaque; its bytes/presence enter the prefix revision.
- Original initial/final replacement checks, complete origin snapshot, candidate materialization/restoration/data inventory and source/software bindings.
- Original startup request/plan/recipe/native preflight, parent possible-effect boundary and synced child `write-start.json`, including original empty-project/engine/recipe bindings.

Later replacement/startup reports are retained/hashed without being required as successful reports. Missing/torn/incomplete bytes never become command-completion evidence. A declared successful original cutover is refused here; use ordinary inspection and separate current observation.

Copy [the template](../../examples/deployment/cutover-adopt-activation.json). Replace every placeholder, choose a fresh UUID/actor/rationale/mode and pin the exact preview `predecessor` and six `admission` values. An absent old report is explicitly `null`. Paths resolve against the new request file; the gateway directory/configuration must be the original one.

Independently obtain/review the actual gateway head and selected Docker context's current service/container bindings. Supply one full container ID per original planned service, without duplicates/omissions. `apiDataMountSourceSha256` is the existing Docker observer's hash of the actual selected API bind source, not a content/restoration hash or guessed host path. Physical aliases and Docker Desktop path translation need operator review. Set acknowledgements to `true` only after actual inspection. The template was authored, not executed.

## Run a separately retained attempt

```sh
node services/api/dist/manageDeploymentCutover.js adopt-activation --request PRIVATE_ADOPTION.json --request-sha256 ACTUAL_REQUEST_SHA256 --output data/new-adoption
```

Output must be new and outside source histories/runtime bind paths. Existing directories, claim ancestors and nested installation/control journals are refused. Copy original immediate controls, complete frozen parent and replacement origin, retained candidate records and original checks/startup history privately. Both historical snapshots are retained independently; budget space accordingly. Partial staging and unselected later observations are not promoted into success. Recheck original/retained-copy revisions, new request and observed controller software at action checkpoints.

Fresh selected-project observations reconstruct service/image identity, readiness, exact project stability and complete Docker build evidence using the existing collector and pure state computation. Every current container ID must match the new request. This binds selected current containers, not a continuous no-recreation history or their existence at the original command's return.

The API needs a read-only root filesystem, no privileged mode and one read-write bind at `/app/data`, matching the selected source hash, without overriding nested data mounts. Fixed scalar reads confirm `SODPUB_DATA_DIR=/app/data` before/after collection; other environment values are not retained. Current API container/mount observations must match the collector's bracketed observations. **No live data files, restoration receipt or ownership claim are opened.** Historical pre-start continuity and current mount identity remain separate claims.

The original runtime API public-base policy must equal the stable gateway origin. A bounded unauthenticated GET of exactly `/sodpub-build.json` at the selected target must match the current frontend's full Docker build summary/identity. No credentials, redirects or retries. Matching declarations do not attest endpoint/container ownership, correct API forwarding, portal availability or external readiness; review network/DNS ownership separately.

After a synced routing intent, repeat current candidate/environment/public-build checks and source checks, and require the same actual expected route. Mutating modes use the existing authenticated maintenance/drain admission and immutable gateway append. `observe` only reads routing. Final success requires actual serving/adoption observation of the exact selected head/target and retained gateway history. Availability after that finite observation is not guaranteed.

## Failure and offline inspection

Retain all output and inspect actual routing/containers before any further action. Mutating modes record `effects=possible` from the routing intent, before append; a late error can leave the route active. `observe` retains private evidence but always reports gateway effects as `not-requested`. No automatic retry, rollback, claim repair, partial-file deletion or API start is added.

Another explicitly authored request can select unchanged original activation evidence and actual current routing. It never silently reuses an adoption output or rewrites earlier results.

```sh
node services/api/dist/manageDeploymentCutover.js inspect-activation --directory data/new-adoption --attempt-sha256 ACTUAL_ATTEMPT_SHA256 --result-sha256 ACTUAL_RESULT_SHA256
```

Inspection reads only retained local evidence: original snapshots/admission, ordered hash-linked stages, recorded Docker captures with independent service reconstruction, environment/mount brackets, public build bytes and gateway histories/status. It follows no embedded original path and contacts no daemon/gateway. Missing final reports grant only request/attempt/software scope; incomplete reports verify their claimed prefix only. Extra unreferenced partial files do not become completed stages. Hashes/operator names are not signatures or institutional identity verification.

This closes a source-level interruption handoff. Same-declared-version operation supplies no cross-version migration, physical fencing, external restoration, institutional TLS/network setup or application queue drain proof. Whole Node/Docker/portal/recovery acceptance remains required.
