# Controlled native API/frontend startup and stop

The [native capacity extension](native-capacity.md) now carries the pinned installation policy through preparation, stationary/stopped evidence, explicit resume and controlled replacement/local history inspection. Research uses explicit version-2 evidence and selected larger bounds; existing version-1 procedures/defaults and the independent Node/software/controller limits below remain. New runtime behavior remains functionally unverified.

Unreleased source implementation, **28 October 2026**. This connects the [prepared candidate](native-installation.md), [preserved Node software](node-runtime-preservation.md), [private runtime configuration](native-runtime.md) and [native frontend](native-frontend.md) to one foreground supervisor. New start/stop/inspection paths have not been executed as verification. The finalized 1.145.0 source archive remains unchanged. See the [implementation record](../research/native-start-implementation-2026-10-28.md).

## Operator action

The [Linux service-manager handoff](native-service.md) can render a separately reviewed systemd unit invoking the retained declared controller with these explicit source/operator/new-output bindings. It does not install, enable or execute the unit, and its new paths remain unverified. System-manager process/cgroup activity is distinct from the ready/owner reports below.

Use the current trusted compiled working tree as controller. Before the first controlled start, stop every consumer of the selected candidate/data and select an unused private output directory whose parent exists. Keep the candidate, interpreter, dependencies, configuration and profiles stable. Both retained API and frontend packages must declare `sodpubSupervisionContract: "sodpub-development-1"`; older packages are refused before a child starts. Rebuild/preserve/prepare the intended newer candidate explicitly rather than changing an already pinned package.

```sh
node services/api/dist/manageNativeStart.js start --runtime /private/native-runtime --runtime-sha256 ACTUAL_RUNTIME_SHA256 --assembly /private/native-candidate --output /private/existing-parent/new-native-start --actor OPERATOR --rationale "Explicit controlled native start" --all-processes-stopped true
```

This is a future operator command, not an executed test. **`start` executes the selected retained interpreter and application programs with the selected persistent data.** An API can resume existing queued work, background monitoring and configured provider actions. This command is not a read-only compatibility probe or an offline replay. Original approvals and the application's normal authorization rules still apply. The controller neither grants an approval nor reconciles external effects.

The command remains resident. Use **q + Enter** in its terminal or send SIGINT/SIGTERM/SIGHUP to request cooperative stop. Nonterminal stdin EOF does not imply a stop; a service manager must signal the controller and allow drain. Leave it alive until actual child exits/log closure and the final receipt. There is no daemon installation, external HTTP shutdown route, automatic restart, remote stop command, ownership recovery or forced kill.

## Admission and observation

Before spawn, the controller runs complete pinned before-first-start verification, which can temporarily acquire/release API data ownership through the existing verifier. It then checks the actual retained package supervision declarations and copies the six exact runtime configuration files into the new history. The old runtime request, OS snapshot, attempt, launch, empty dotenv and final manifest retain their original bytes/hash. Original assembly/runtime files are not rewritten.

The private role environment is recorded and synced before spawn: the exact role launch environment plus a new UUID session. Node adds its private IPC descriptors; this is not an attestation of every OS-level startup variable, loaded module or library. The frontend does not inherit API secrets. Child creation uses the captured absolute interpreter, argv, cwd and explicit environment without a shell. On Windows the child is detached from the controller's process group while remaining owned through its child handle and private IPC. No PID lookup or PID-based termination is used.

The API starts first. Ready messages must match session, owned PID, contract, actual bind address/port and configured shutdown deadline. The controller reads the actual data-owner record and binds its original ID/PID; maintenance/restore barriers refuse a matching state. Only then does it start the frontend and check its actual bind/API origin. The API ownership observation repeats every two seconds while listening. A changed/unavailable owner requests stop; it never removes a claim or selects a replacement process.

`listening-observed` records matching private ready observations and the owner reading at that time. It is not an HTTP probe, loaded-byte attestation, authentication/browser check, external-service verdict or whole-tool readiness result. No HTTP verification request is made by this supervisor.

## Drain and uncertain outcomes

Stop is idempotent and ordered: frontend admission/proxy/file work settles while the API remains available, then the API drains its own writers. Each stop uses one UUID request. A same-ID control message may be sent again when ready is observed if cancellation preceded handler registration; this does not retry an application operation or spawn a replacement. Parent disconnection and broken stdout/stderr request local drain. Repeated console signals remain handled during supervised drain.

The controller separately records stop transmission, clean acknowledgement, actual child exit and closure of both observed pipes and private log handles. It waits for these owned handles even after an observation timeout. A ready wait is 90 seconds; a stop warning is the API's configured deadline plus five seconds, or 305 seconds for frontend observation. These warnings never mean the process exited. The API retains its existing configured shutdown deadline and may exit unsuccessfully when it cannot drain; the supervisor does not extend that into a confirmed outcome or erase its claim. Frontend drain has no supervisor forced-exit deadline.

`stopped-confirmed` requires observed children to acknowledge clean stop, exit with code zero without a signal, close their logs without I/O errors, and leave the selected API owner/maintenance records absent. A clean stop after another failure retains its original failure reason; the CLI returns failure for that run. `stop-unconfirmed` and partial output must be retained for inspection. A hung child keeps the controller waiting; host interruption or a missing receipt never proves clean shutdown. Follow [official ownership/recovery procedures](api-data-ownership.md) separately when needed.

## Private history and bounded logs

The [stopped-state/resume extension](native-resume.md) adds a complete original stationary inventory, a later stopped-data continuation and optional retained predecessor inputs. New attempts use version 2 with an explicit predecessor reference; history inspection still accepts version 1. It keeps the original first-start verifier strict and adds separate used-data admission. Full new observer/checkpoint/resume behavior remains unexecuted.

The root contains `native-start-attempt.json`, `configuration/`, `events/`, `roles/`, and completed `native-start.json`/`native-stop.json` when sealing succeeds. Configuration contains exactly the six known files for a complete preflight. Each role can contain `environment.json`, `stdout.log`, `stderr.log`. Partial failures can leave fewer files or incomplete unreferenced files. Outputs are exclusive/private and are never reused, erased or silently repaired.

Each of at most **256** events is an exclusive synced JSON file, at most **64 KiB**, with sequence/startup/session/owned-PID/request bindings and the previous raw file SHA-256. Each report, environment and root metadata file is bounded to **2 MiB**. The pinned report binds its event-head prefix and the original attempt/configuration proofs. This is unsigned local evidence, not a tamper-proof institutional audit service. It is not an atomic filesystem snapshot against an administrator rewriting files concurrently.

Each of four streams retains at most a **4 MiB prefix**. The controller drains and hashes all bytes it actually observes, records total counts/full observed-stream SHA separately, and requests cooperative stop on the first log limit/I/O failure. Truncated tails are not retained or independently reproducible from the prefix; overflow beyond a safe integer is explicitly unknown. Log closure, truncation and errors remain distinct. Logs/environments/source locations may contain credentials and other private information. Normal file modes do not configure institutional ACLs.

## Inspect one pinned history

Retain the returned report SHA-256 separately. Later inspection selects a report explicitly:

```sh
node services/api/dist/manageNativeStart.js inspect --directory /private/native-start --report native-stop.json --report-sha256 ACTUAL_STOP_REPORT_SHA256
```

The history inspector checks the selected report, exact attempt/configuration/environment bindings, event prefix and finalized retained log bytes. It rejects linked/unknown layout entries and invalid bindings within that prefix. Later event files, the other report, unreferenced partial configuration/role files and unsealed logs are identified as unverified. A startup report can be inspected while later stop observations exist; it does not silently incorporate them. A truncated full-stream digest is a recorded observation, not a reconstructed tail.

Inspection never follows original assembly/runtime/data locations, invokes before-start verification on changed/live data, loads retained programs, signals a process or infers current availability from a PID or old ready report. Do not rerun the original fresh-data verifier after legitimate application writes to obtain a status report. The original before-first-start admission remains strict. A separate [stopped-state workflow](native-resume.md) implements explicit later resume against original stationary and latest stopped-data proofs. Current independent availability collection, service-manager integration and full installation/portal compatibility remain separate work.

Actual Node/Windows/POSIX/IPC/start/stop/cancellation/corruption/authenticated browser/provider/recovery verification remains scheduled for **23–30 November 2026** in the [delivery plan](../technical-delivery-2026-11-30.md). Ordinary coordinated development restoration is separately scoped and does not exercise this new native supervisor/frontend server.
