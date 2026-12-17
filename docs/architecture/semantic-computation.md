# Shared owned Node computation and semantic calculations

Unreleased source implementation, **6 November 2026**, after finalized **1.145.0**. Initial CSV execution and selected semantic calculations now use one shared parent-side Node process transport. Existing API readers/writers retain their original domain locks, revision checks and commit order. New process/IPC/serialization, output-equivalence, resource, shutdown, browser and Node/Docker acceptance remains deferred to **23–30 November**.

## Selected calculations

A later same-day [official profile connection](official-computation.md) adds complete locked original-source reconstruction and validation to this boundary. It retains the original validator and parent assessment writer; its new runtime behavior remains unverified.

| API calculation | Private method | Existing core function |
| --- | --- | --- |
| Instance RDF with unique resource identity | `instance-rdf` | `createInstanceRdf` |
| Instance RDF with explicitly shared child identity | `shared-instance-rdf` | `createSharedInstanceRdf` |
| Local SODPUB DCAT core-shape validation | `dcat-validation` | `validateDcatMetadata` |
| Complete locked official DCAT-AP.de profile | `official-dcat-validation` | `validateOfficialDcat` after source-payload reconstruction |
| Complete explicitly selected local graphs | `composed-instance-rdf` | `composeInstanceRdf`, with typed domain-error reconstruction |
| Metadata materialization HTML/PDF reports | `publication-reports` | Shared original HTML template and PDF drawing helpers, parent-owned writes |

The API's `instanceRdf.ts` and `metadataMaterialization.ts` keep their original computational statements, selected identity branch and argument expressions. Only their imported calculation bindings change to typed API adapters. The existing core algorithm modules remain unchanged. CLI/offline replay and direct core callers retain their original invocation paths; they do not automatically fork.

`services/api/src/semanticComputation.ts` captures its expected compiled-core digest at module initialization, before later requests or a possible rebuild. The later [admission controller](computation-admission.md) replaces its original unbounded promise tail with **one active slot and eight waiting requests**, with a 30-second monotonic waiting deadline. Preparation starts inside the slot; actual-child-close settlement precedes reuse. Both success and failure dispatch the next eligible request. Original initial-execution concurrency remains separate, so this is not a whole-installation process/CPU quota.

The waiting queue remains in memory. Admission now bounds its count and waiting time; it adds no persisted queue or total active-execution deadline. It can retain caller inputs and their existing locks while waiting. HTTP activity and background-operation lifetimes remain authoritative. Pending inputs, cold-process overhead and aggregate API/container memory still require measurements and operational limits; this source change does not establish measured capacity or responsiveness. The later [composition connection](composed-computation.md) adds the fifth fixed calculation while preserving the original graph algorithm and parent preview/retention scope.

## Parent ownership and immutable inputs

All current model/source/target/profile reads and reviews occur in their existing parent-side scope. Instance RDF still uses the same complete tuple: parsed CSV, primary definition, imported assignments, local/foreign relations, optional graph policy, nested resources and nested relations. Explicit `undefined` positions are retained by the selected advanced IPC serialization. No column coercion, truncated row subset, ontology substitution or new review decision is introduced.

For local SHACL validation, the parent reads the original default `infra/shacl/dcat-dataset-shapes.ttl` when the caller did not supply shapes. It sends those exact source characters as `shapesTurtle`. The private child requires explicit shapes rather than choosing another default file. The parent checks returned source/shape and both DCAT input hashes, profile/status and result shape before admitting it. RDF results must match the selected method version, original row count and existing graph/Turtle bounds. These checks are not an independent repetition of the algorithms.

The semantic child accepts only the four fixed calculation methods. It receives no job-directory write command or domain lock implementation; it invokes the original calculation functions on their supplied inputs and returns data. Dataset output, metadata/RDF histories, software-evidence capture, policy checks, package staleness, approval, audit, archives and portal operations remain in the parent, under their existing locks and gates. Calculation slots themselves do not acquire domain locks, avoiding a new lock-order dependency inside the slot.

The local shapes describe the SODPUB DCAT core scope. The official DCAT-AP.de profile validator now uses the same boundary through complete original-source snapshots; RDF contract checks, HTML/PDF reporting, model/ontology preparation and other parent work retain their previous execution paths. This is not complete semantic validation, full OWL reasoning or relocation of every CPU-heavy API function.

## Shared transport and initial compatibility

`ownedComputationProtocol.ts` contains browser-safe metadata and the original limits. `ownedComputation.ts` owns fixed entry selection, fork/readiness, request identity, callback serialization, result/failure handling, stderr draining and actual-close settlement. Callers cannot select an arbitrary module path through the transport options. Importing the core index starts no child entry.

The initial path keeps `sodpub-initial-computation-1`, its public observation fields, guards, projection, child entry, task/result validator and original core calls. `initialComputation.ts` becomes its policy adapter: it checks original job/task inputs, forwards acknowledged callbacks, injects the same runtime descriptor and maps shared lifecycle observations to job/operation/task. The existing `initialComputationCodeSha256` export aliases the moved implementation. All original pending-write/actual-close ownership and [orderly quiescence](execution-quiescence.md) requirements still apply.

Semantic requests use `sodpub-semantic-computation-1` and the fixed `semanticComputationChild.js` entry. They admit no checkpoint/progress RPC; they are calculations without dataset mutation. Separate request/protocol/method binding prevents a result from being accepted for another invocation.

Both entries use the owning interpreter with an explicit **1024 MiB V8 old-space request**, **60-second startup** limit, advanced serialization and private IPC. Initial callbacks retain at most **eight pending requests / 1 MiB progress**; result frames retain the **129 MiB** bound. Stderr is fully drained/hashed with a **16 KiB** tail. Old space is not RSS or a cgroup quota, and size checks occur at application boundaries rather than before every transport allocation. Parent input serialization and result validation still consume API resources.

Readiness matches PID, Node version, platform/architecture and exact execution arguments. Parent loaders/debug flags and Node IPC/development control variables are not inherited as execution controls. Business environment otherwise retains the existing trusted-process contract; this is not a security sandbox.

The common disk digest preserves the previous sorted relative `.js` path/length/hash row algorithm and excludes `.test.js`. Each child compares expected core bytes before and after its calculation. This is a disk read-window comparison, not attestation of already loaded code, installed dependencies, native libraries or the interpreter binary. Keep software immutable while running and use the separate [Node preservation](node-runtime-preservation.md) and deployment evidence contracts.

## Completion, observation and shutdown

The transport retains original parent callback errors rather than replacing their class with an IPC failure. Initial shutdown/pause/cancel processing therefore still receives the original parent interruption after the child has closed. Result admission requires a successful matching response, actual zero exit with no signal, pending callback/lifecycle drain and valid result. A result message or IPC disconnect alone cannot settle ownership.

There is no force kill, unreference or total calculation deadline. Natural child exit and existing API/Docker shutdown deadlines keep separate scopes. A lost/timed-out API can leave a child alive; preserve the claim and stop all API/computation/maintenance/restart processes before offline ownership recovery. See [data ownership](api-data-ownership.md) and [initial computation](initial-computation.md).

Initial process observations retain their private journal and public projection. The semantic API adapter currently does **not** persist its transient process observations or raw stderr and adds no new status endpoint, job field or public dataset artifact. Existing operation steps and tracked request lifetimes continue to describe the parent workflow. Runtime placement is not supplied as independent scientific evidence by this adapter; existing source/input/software evidence retains its own scope.

## Verification still required

Compare actual initial and semantic outputs, complete argument serialization (including optional values and nested/foreign/shared models), invalid inputs, shape/input/result mismatches and retained software evidence. Exercise both private entries, original interruption classes, callback/close ordering, failed calculation followed by another request, queued callers with domain locks, account/job continuity, shutdown/deadline/orphan cases, cold starts, HTTP responsiveness and aggregate memory/CPU. Include Windows/native and Docker behavior. No new owned or semantic child has been executed as a functional test. See the [implementation record](../research/semantic-computation-implementation-2026-11-06.md).
