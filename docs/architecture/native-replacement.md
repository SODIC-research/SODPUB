# Explicit native candidate replacement

The [native capacity extension](native-capacity.md) now carries the pinned installation policy through preparation, stationary/stopped evidence, explicit resume and controlled replacement/local history inspection. Research uses explicit version-2 evidence and selected larger bounds; existing version-1 procedures/defaults and the independent Node/software/controller limits below remain. New runtime behavior remains functionally unverified.

Unreleased source implementation, **29 October 2026**. New request/guard/continuity/controller/inspection/CLI/example paths remain unexecuted. Functional, native, browser, Docker and recovery verification is deferred to **23–30 November**; compilation does not establish successful replacement or compatibility.

This connects a [confirmed stopped native run](native-resume.md) to an independently [prepared native candidate](native-installation.md) and its [resolved runtime configuration](native-runtime.md). The operator can explicitly start the new API/frontend against an exact restored copy of the stopped API data. The existing owned-child controller supplies software preflight, private IPC readiness, claim observation, logs and cooperative drain. The predecessor installation and data remain in place.

The implementation admits **the same declared SODPUB version and platform/architecture**, with no data transformation. Different source/build identities within that version are recorded explicitly. It is a concrete native replacement path, not a cross-version migration engine, Docker container replacement, automatic rollback or externally verified deployment upgrade. These broader obligations remain open.

## Preparation and admission

1. Finish the previous native controller through its supported cooperative stop. Retain its exact `native-continuation.json` SHA-256. `stopped-confirmed` alone is insufficient: the selected continuation must also bind its original stationary tree and complete stopped data inventory.
2. Keep all relevant source/target API, maintenance and automatic supervisors stopped. Prevent competing administrators and noncooperating writers for the whole maintenance window. The request records this declaration; it is not a process scanner, distributed lease or enforcement against privileged writers.
3. Preserve a complete API snapshot from this stopped state and prepare a **new, independent** installation/runtime through the existing preservation, materialization and native-runtime workflows. Select restored data and both API/frontend builds. Existing build/profile/secret/configuration checks remain strict; do not relabel an old image/source observation as the new software. Incompatible original build observations must be resolved through legitimate explicit preservation inputs, not erased or ignored by this command.
4. Keep original API data, predecessor run/runtime/assembly and new runtime/assembly separate. The new active API data must be the checked `installation/api-data` inside the new assembly. A fresh/empty runtime, overlap, linked/claimed directory, changed predecessor or stale snapshot is refused.
5. Review external services, brokers, workers, graph/database state, storage, credentials, endpoint routing and institutional permissions. The command replaces only the selected native API/frontend; it neither restores nor reconciles external services. Avoid activating two installations against the same external work unintentionally.
6. Adapt the [private request template](../../examples/deployment/native-replacement-request.json), replacing every path, UUID, zero hash and operator placeholder. Paths resolve relative to the **live request file**. Its original base and canonical selected paths are retained, so inspection never reinterprets a copied request against the output directory.

The request explicitly acknowledges exclusive maintenance, stopped predecessor, snapshot preparation after stop, reviewed external systems and retention of the old installation. These are operator statements. Actual admission additionally rechecks the predecessor's history and complete present stationary/data bytes, the full new before-first-start runtime and restoration, and complete new data bytes. Dates and acknowledgements alone do not establish content continuity.

All old API files, sizes and SHA-256 values must remain identical, including earlier restoration history. All old directories remain present. Exactly **one** additional `.api-data-restorations/<new restoration UUID>.json` is permitted, with the digest independently bound by the checked new materialization/restoration. No other file is skipped or silently regenerated; extra, missing, different or incomplete data refuses activation. File modes, ownership, ACLs and extended attributes are not part of this API-data content equivalence.

## Foreground activation and stop

After compiling the trusted controller, calculate the exact request-file hash through ordinary operating-system tooling and run:

```powershell
$replacementRequestPin = (Get-FileHash -LiteralPath data/native-replacement-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageNativeReplacement.js start --request data/native-replacement-request.json --request-sha256 $replacementRequestPin --output data/new-native-replacement --all-processes-stopped true
```

This **executes the selected retained applications**. It is not an inspection command. The output parent must exist and the output directory must be new and disjoint from the request, predecessor and selected candidates/data. Existing/partial output is never reused. New replacement requests also refuse output nested inside an earlier native run, runtime, assembly or replacement attempt.

Before admitting any child, retain the exact request, operator/controller attempt, observed controller software inventory, original predecessor metadata, new runtime/assembly/materialization/restoration/data evidence, sealed admission and a possible-effects boundary. The existing native controller independently performs its normal before-first-start checks. A trusted callback immediately before its first child admission repeats original predecessor/data checks, new data continuity, request/admission byte pins and the controller software identity. A failed callback admits no child. This is cooperative admission among declared stopped writers; no atomic fence against an outside administrator is claimed.

The controller software sidecar reuses the existing bounded API/core/package-lock/license observation. It binds current observed API code, compiled core, lock/package/notices and Node/platform context. It does not capture installed dependency bytes, the controller interpreter binary/flags or external environment, and does not attest the bytes already loaded by Node. The separately retained candidate capsule keeps its own stronger selected-application preservation rules; neither observation is silently promoted to a complete execution-environment proof.

The API starts first, its private readiness and exact ownership are observed, then the frontend starts. The original child reports retain their normal meaning: `listening-observed` is a private process/IPC observation, not HTTP, browser, portal or whole-tool acceptance. Parent replacement reports bind that child history and keep the old/new source identities and data continuity separate.

Keep the foreground controller alive. Use **`q` followed by Enter**, SIGINT, SIGTERM or SIGHUP for cooperative frontend-first/API-second drain. A broken output pipe also requests drain. Actual owned handles, exit status, acknowledgement, logs and claim release retain their existing stop rules. No forced kill, ownership removal, auto restart, auto retry or automatic return to the predecessor occurs. An unconfirmed stop or metadata write failure retains partial output and requires inspection.

Admission and inspection have a cooperative four-hour deadline; existing file scans keep their own stricter bounds. The admission timeout does **not** schedule shutdown of a successfully running application. Successful stop can produce a normal new child continuation in `run/native-continuation.json`. Subsequent explicit resume, or the existing [systemd rendering workflow](native-service.md) for a resume selection, can use that new run; the old first-start restoration is never treated as current after data changes.

## Retained layout and history-only inspection

```text
replacement-request.json          exact original private request
replacement-attempt.json          request base, paths, operator, controller
controller-software.json          observed controller API/core/lock/notices
replacement-admission.json        original and candidate identities/proofs
replacement-boundary.json         possible-effects marker before child controller
replacement-start.json            pinned child startup observation
replacement-stop.json             pinned child stop/optional continuation
predecessor/                      original continuation/stationary/stop/assembly metadata
candidate/                        original runtime/assembly/materialization/restoration and data inventory
run/                             ordinary native controller output and event/log histories
```

The old run's complete event/log prefix is checked during admission but is not copied into `predecessor/`. The original installation/run remains required as preservation evidence. The local replacement inspector verifies the retained predecessor **input bindings**, not a self-contained copy of that older complete history.

Use the exact parent report hash printed during the selected phase:

```sh
node services/api/dist/manageNativeReplacement.js inspect --directory data/new-native-replacement --report replacement-start.json --report-sha256 ACTUAL_START_REPORT_SHA256
node services/api/dist/manageNativeReplacement.js inspect --directory data/new-native-replacement --report replacement-stop.json --report-sha256 ACTUAL_STOP_REPORT_SHA256
```

Inspection checks the parent request/attempt/admission/boundary, copied proof bytes, original/current candidate associations, exact content continuity, corresponding new child event/log prefix and any selected child continuation/baseline. It opens only the retained replacement directory. Original source/data locations and PIDs are not reopened, observed or signaled. The other phase, later events and current availability are outside the chosen pinned observation; there is no signature or independent custody attestation.

Request size is bounded to **64 KiB**, parent metadata to **128 KiB**, controller software JSON to **1 MiB** (its existing 4,096-file / 64 MiB observed-code limits), each retained API inventory/continuation to **8 MiB**, original stationary metadata to **64 MiB**, assembly/runtime/stop metadata to **2 MiB**, materialization metadata to **32 MiB**, and restoration receipt to **16 KiB**. Existing full stationary and API-data file/count/streaming limits still apply. Metadata parsing needs bounded but potentially substantial controller memory; these file limits are not a process heap guarantee.

Requests, source paths, original configuration evidence and child logs are **private and unredacted**. Normal private file modes are not institutional ACL provisioning. The command creates private output and briefly acquires/releases normal cooperating offline API-data claims for stable inventory observations; it does not transform application data. Keep both installations and partial histories until deliberate maintenance decisions resolve them.

## Remaining completion evidence

Final-window work must exercise complete original run/stop/snapshot/new preparation/replacement/UI/provider flows, earlier/changed/extra/missing data, exact additive receipts, source/configuration changes, request/base/pin drift, overlaps/claims, cancellation, partial files, stream errors, late child failure, safe drain and new continuation/resume. Verify actual Linux/Windows interpreter/library/permission/signal behavior and external-service/routing coordination. Cross-version format migration, Docker replacement and institution-specific operational acceptance remain additional implementation/verification work. No new example, parser, constructor, guard, reader, inspector, foreground start or service-manager operation was executed for this increment.
