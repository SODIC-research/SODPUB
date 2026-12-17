# Native stopped-state binding and explicit resume

The [native capacity extension](native-capacity.md) now carries the pinned installation policy through preparation, stationary/stopped evidence, explicit resume and controlled replacement/local history inspection. Research uses explicit version-2 evidence and selected larger bounds; existing version-1 procedures/defaults and the independent Node/software/controller limits below remain. New runtime behavior remains functionally unverified.

The separate [native candidate replacement workflow](native-replacement.md) now uses an original stopped continuation to admit a new independent restored candidate with exact data-content continuity. Ordinary resume still binds the same stationary software/data locations; its original verifier is not relaxed. Replacement and its new before-spawn callback remain unexecuted, with final-window verification deferred.

Unreleased source implementation, **28 October 2026**, extending [foreground startup/stop](native-start.md). It separates the original [before-first-start verifier](native-runtime.md) from a later run against legitimately changed application data. No new collector, inventory/guard, inspector, checkpoint, CLI, start, stop or resume path has been exercised as verification. See the [implementation record](../research/native-resume-implementation-2026-10-28.md).

## Bind the first complete candidate

The first controlled `start` still requires complete original candidate/data/configuration verification. Before it admits a child, it captures a complete stationary inventory of the selected canonical assembly/runtime roots, repeats original verification, and rechecks that stationary tree. The original verifier is not relaxed for used data. `native-stationary.json` records exact file bytes/SHA-256/normal permission bits, directories, internal prepared-project link spelling hashes and canonical targets, platform/architecture/version and source pins.

Only descendants of the **one actual active data directory** are excluded: `installation/api-data` in restored mode, or `state/api-data` in fresh mode. Its real directory is retained in the layout. Unused original data, original archives/capsules/dependencies, prepared software, configuration, profiles, original receipts and runtime metadata remain covered. There is no configurable ignore list or extension-based exclusion. Internal links are allowed only inside the prepared `assembly/node/project` namespace and must retain their exact spelling/target/kind. All other links/special paths or unsupported layouts refuse the observation.

Hold these roots stable throughout startup and use. Writes to configuration, profiles, software or other stationary paths prevent continuation sealing. Deliberate upgrades/configuration changes require a separately prepared candidate and explicit state/migration work, not acceptance of a new stationary baseline during resume. This workflow is same-location/same-platform; it does not relocate junctions, upgrade packages or attest loaded bytes, native OS libraries, global tools/certificates/SDK credentials or arbitrary literal external paths.

## Observe state only after owned children stop

After a successfully listening run, the supervisor first waits for the existing ordered clean acknowledgements, actual zero exits and pipe/log closure. With API ownership absent, it observes the entire stopped API-data inventory twice under one temporary cooperating owner, checks the full original stationary tree, then repeats the two-pass owned data observation. Both observations must match. Temporary metadata is released through the existing ownership implementation; no claim/barrier is recovered or manually cleared. An ownership failure remains uncertain.

The resulting `native-continuation.json` binds its own startup/operator/source, the exact completed `native-stop.json`, the **original** stationary file proof and the complete stopped data inventory/revision. It does not copy data or create a backup. Keep separate official [data snapshots](api-data-snapshots.md), original preservation material and external-service evidence. Application data may have legitimately changed since initial restoration; changes after the stopped observation must refuse resume.

Checkpoint I/O runs after the user has requested process stop, with its own cooperative **four-hour** bound. The controller must stay alive for it. That bound is an observation/cancellation limit, not permission to clear ownership or infer a completed write/exit. A failed checkpoint can coexist with confirmed earlier child termination; the returned continuation state and CLI exit remain failures. A failed/nonlistening startup, unconfirmed stop, changed stationary tree, uncertain owner, partial file or missing final receipt never grants a continuation. Incomplete files remain private in place.

## Select the next run explicitly

The [Linux service-manager handoff](native-service.md) can render a separate private unit for one explicitly selected prior continuation and fresh next output. It retains the same complete admission and stop/checkpoint semantics; no unit is installed/enabled/started and no new service-manager behavior has been exercised. This does not choose a latest continuation or create an automatic restart policy.

Retain the actual returned continuation SHA-256. Stop every consumer of the same data/candidate, keep restart policies disabled, and select a new private history output:

```sh
node services/api/dist/manageNativeStart.js resume --runtime /private/native-runtime --runtime-sha256 ORIGINAL_RUNTIME_SHA256 --assembly /private/native-candidate --previous /private/previous-native-run --previous-sha256 ACTUAL_CONTINUATION_SHA256 --output /private/existing-parent/new-native-run --actor OPERATOR --rationale "Explicit resume of retained stopped state" --all-processes-stopped true
```

This is future operator documentation, not an executed example. **`resume` executes retained programs and persistent state**, including existing approved/queued work and configured background/provider actions. It is not inspection, approval, rollback or external-effects reconciliation. It does not select a latest run automatically, install a service, retry/restart a process, kill a PID, acquire a stale claim or guarantee distributed fencing. Two competing consumers remain governed by the API's existing cooperating ownership claim. Operators must maintain the selected chain; an old pin does not establish global recency or prohibit a consciously selected branch with exactly matching stopped data.

Admission checks the prior pinned continuation/stop history, actual complete stationary bytes/modes/link bindings, exact present data inventory/revision before and after the stationary check, unchanged original runtime/source pins and the same canonical data location. It never asks the old restoration verifier to accept changed data. The new run retains the three original predecessor manifest/stationary/stop files plus the original stationary inventory, without rewriting old histories. Its version-2 attempt records the explicit predecessor directory/pin; history inspection retains support for older version-1 attempts. A full older event/log history is not copied into each descendant: preserve the prior run separately for a complete chain audit.

The same API-first/frontend-second ready/owner observations and frontend-first/API-second drain apply. New ready reports remain historical, and real auth/browser/service/provider compatibility is not implied. A new continuation can be sealed after the next eligible clean stop, retaining the original stationary baseline and the latest stopped data inventory.

## History-only inspection

```sh
node services/api/dist/manageNativeStart.js inspect-continuation --directory /private/previous-native-run --manifest-sha256 ACTUAL_CONTINUATION_SHA256
```

This verifies local manifest/stationary/data-revision/stop proof bindings and the stop report's own event/log prefix. It reports counts/hashes without printing private data inventories or role environments. It does **not** reopen original candidate/data paths, read present API data, signal or inspect PIDs, start a process or attest current availability. Existing `inspect` for one start/stop report identifies continuation files outside its scope; it checks locally retained predecessor input bindings for a completed resumed preflight without recursively reading old source locations or claiming the absent older event prefix.

## Bounds and deferred evidence

Stationary trees are bounded to **500,000 files**, **250,000 directories**, **10,000 links**, **1,000,000 visited entries**, **128 levels**, **1,024-character paths**, **8 GiB/file**, **128 GiB total observed file bytes**, and **64 MiB serialized inventory metadata**. The actual serialized limit can be reached earlier. File reads stream; nested inventories and JSON still need bounded controller memory. Full roots may be large, and first-start/stop/resume rechecks deliberately read their full contents. Ordinary directory ACLs, xattrs, OS dependencies and external state are outside this file/mode scope.

The existing data inventory retains **10,000 files / 4,096 directories / 512 MiB per file / 2 GiB total / 8 MiB metadata** limits. Claims, maintenance files and restore barriers are excluded from snapshot data but governed by ownership admission; a restore barrier refuses acquisition. Continuation metadata is bounded to **8 MiB**, original start/stop reports remain **2 MiB**, and private permissions are not institutional ACL provisioning. No signature or atomic filesystem snapshot against a noncooperating writer is claimed.

Real first-start/modified-data stop/resume, partial/I/O/cancellation/claims, large inventories, Windows/POSIX links/modes, history/lineage corruption, configured authentication and full Node/Docker/browser/portal/recovery evidence remain for **23–30 November 2026** in the [delivery plan](../technical-delivery-2026-11-30.md). Version **1.145.0**, its original ZIP, license and branding exceptions are unchanged.
