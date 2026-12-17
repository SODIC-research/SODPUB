# Explicit continuation of an interrupted freeze

**Unreleased, 30 October 2026. Source implementation connected; all new preview/guard/reader/continuation/CLI/HTTP/Docker/example behavior remains unexecuted.** Final-window runtime verification remains 23–30 November.

The [two-phase cutover](deployment-cutover.md) can lose confirmation after maintenance was committed or while stopping/capturing the old installation. A version-2 freeze request now permits an explicitly selected **new** controller to finish that first phase while the expected maintenance route remains held. It performs a fresh normal controlled stop and a fresh full data capture; it does not convert an old partial outcome into success or continue an unfinished archive stream.

Version-1 fresh freeze still requires its original serving predecessor. Existing version-1 request/header inspection remains strict. Only `continue-freeze` accepts version 2; ordinary `freeze` does not silently adopt maintenance. A successfully completed new freeze, including its fresh snapshot, can be selected by the normal later candidate-preparation/activation workflow.

## Select the old control prefix

First stop and await completion/exit of every controller or maintenance command for this interrupted operation. The required `previousControllersStopped` acknowledgement is an operator declaration: older attempts do not contain an independently verifiable process lease. A preview, owner file or absence of a final result is **not** evidence that a controller exited. No process is killed, claim removed or writer taken over automatically.

```sh
node services/api/dist/manageDeploymentCutover.js preview-freeze --directory data/incomplete-freeze --attempt-sha256 ACTUAL_OLD_ATTEMPT_SHA256
```

An optional `--result-sha256` binds a selected present report. Preview reads only bounded local immediate control files: original request/attempt/controller/policy, present result/checksum/input metadata and ordered stage envelopes. It opens no saved original path or child payload and queries no daemon, gateway or process.

Retain the returned `prefixSha256` and actual `resultSha256`, which is null only when the report is absent. A final incomplete/unreadable report remains selected as its original bytes and hash. A single unreadable or contradictory **last** stage can be retained as an opaque unconfirmed tail. Earlier damaged stages, gaps or contradictions with a valid report's claimed verified prefix are refused. This is a metadata-integrity selection, not proof that any old stop, capture, HTTP request or container action succeeded. A complete frozen predecessor is not continued; use its normal activation path.

## Author the new operation

Copy [the version-2 request template](../../examples/deployment/cutover-continue-freeze.json). Replace all placeholders and generate a new UUID distinct from every earlier request. Select the old attempt, exact prefix revision and exact report hash/null from the preview. Keep the same gateway state directory and configuration and the same old frontend slot.

Supply two explicit stop inputs:

- `continuation.stopRequestFile` selects the **original exact stop-request bytes**, possibly from a separately retained copy. Its hash must equal the old freeze request's selected stop hash. Embedded relative startup paths retain the old attempt's original input base; moving this copy does not reinterpret its authority.
- `predecessor.stopRequestFile` is a **new normal stop request**, with the current actor/reason matching the new continuation. It must select the same original startup attempt/directory and exactly the same service/container-ID pairs. It can explicitly choose its own allowed wait deadline. It cannot substitute another project, resume action or unchanged-monitor policy.

The selected gateway head must be maintenance from the previous freeze's exact generated intent. For another interrupted version-2 continuation, its already-held selected maintenance head can also be adopted. A later unrelated serving/maintenance selection, changed configuration, pending competing routing reservation or reused change UUID blocks the new operation. The metadata does not establish institutional endpoint ownership or physical storage fencing.

```sh
node services/api/dist/manageDeploymentCutover.js continue-freeze --request PRIVATE_VERSION_2.json --request-sha256 ACTUAL_NEW_REQUEST_SHA256 --output data/new-continuation
```

The controller retains the selected immediate predecessor's control bytes, original stop authority and new stop input before writing a version-2 attempt. It records its own current observed software identity separately; it does not relabel the old controller's code or load/execute retained source.

It requires a live same-head authenticated maintenance/drained gateway observation, commits a new ordinary maintenance intent with the new identity and observes its adoption. It then runs the ordinary exact-container stop. Containers already in the required zero-exit state retain the existing already-desired semantics; actual current state is checked again, and remaining running containers are controlled only by the new explicit stop request. The subsequent capture uses the ordinary complete current stopped-project observations, two full content streams, private-copy normalization and a new snapshot. Partial old archives and snapshot claims are not reused.

The selected predecessor prefix and original stop bytes are rechecked at command checkpoints. If they change, no later action is admitted through that checkpoint. This is a cooperating-controller check, not an OS-level fence against a writer that falsely remained active. Other API/background/external writers retain their separate explicit stop obligations.

## Retained scope and later activation

The new attempt stores:

| Path | Retained content |
|---|---|
| `continuation/` | Selected immediate old control files and stage bytes only; no old child-data/archive tree |
| `continuation-prefix.json` | Exact selected file inventory, complete metadata stages, opaque tail/report scope and revision |
| `continuation-stop.json` | Original selected stop-request bytes |
| `continuation-current-stop.json` | New stop-request bytes, bound to the same original startup/container set |
| Normal `steps/`, `gateway/`, `stop/`, `capture/` | New actual maintenance/stop/capture outcomes and fresh complete snapshot |

The existing `inspect` command recognizes both request/attempt versions. It verifies the retained immediate predecessor/control binding without reopening original paths, and checks the new completed children/payload independently. A full new routing history must also contain the expected old maintained head. Missing final results retain their limited scope. Original ancestors and child evidence remain separately retained; copying an immediate control prefix does not claim full ancestor or old payload verification.

A completed version-2 freeze is copied/inspected by normal activation without discarding this continuation metadata. A second interruption can be selected as the next immediate predecessor, with another new request and fresh capture. This is explicit new execution, never automatic same-operation replay. Requests that already reached a declared complete frozen result are refused even when its final checksum is unavailable; inspect that result separately.

Prefix selection is bounded to **16 MiB**, each ordinary stage/result to **256 KiB**, controller software to **1 MiB** and selected manifest metadata to **8 MiB**. Only one unconfirmed final stage is accepted; existing eight-stage, gateway-generation, request, snapshot, history and command deadlines remain. Fresh capture can retain another **4 GiB** of staging/snapshot payload. Old partial and complete files are kept; nothing is rotated, deleted, overwritten or silently merged.

Actual interruption/writer-exit/partial-byte/changed-prefix/routing/configuration/timeout/storage/permission cases and the whole later replacement/activation chain still require final-window verification. Adopting an already-started candidate after interrupted activation, broader recovery coordination and cross-version data migration remain separate open work. A late activation failure still does not imply maintenance or absent effects.
