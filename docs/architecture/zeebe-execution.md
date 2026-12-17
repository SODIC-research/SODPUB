# Optional real Zeebe coordination

**Retained version-1 guide.** New managed Zeebe jobs now use the [eight-task version-2 adapter](eight-task-zeebe.md), with the same explicit deployment settings and API ownership. The two-stage process described below remains for existing version-1 bindings and is deployed alongside version 2. Neither adapter's runtime/equivalence is established by compilation. Existing bindings are not migrated; exact code/input guards still apply.

Version-1 bindings use [four sealed preparation tasks](staged-preparation.md) inside their prepare activation and [three completion handoffs](staged-completion.md) inside their complete activation. That legacy model keeps two task types and its existing reviewed-message boundary. New version-2 bindings activate the eight logical tasks separately, as described in the linked guide above. Runtime verification for both protocols remains deferred.

Status: **Unreleased implementation, runtime/recovery tests deferred**. The default remains the API's local queue. Selecting Zeebe now runs two real computational stages through that same queue; the worker no longer simulates successful execution in `SODPUB_WORKER_MODE=zeebe`.

The shared TypeScript protocol is in `packages/core/src/workflowExecution.ts`. `infra/bpmn/sodpub-execution.bpmn` is the executable adapter model, with process ID `sodpub_reviewed_pipeline_v1`. The older eight-task `infra/bpmn/sodpub.bpmn` and its generated contracts remain a separate target model. Its eight simulated task contracts are **not** eight independently implemented workers.

```mermaid
sequenceDiagram
  participant U as Workbench
  participant A as API and retained execution journal
  participant W as Worker bridge
  participant Z as Zeebe
  U->>A: Upload CSV
  A-->>U: 201 preparing, Location execution
  W->>A: Read retained message intents
  W->>Z: Publish start after deploying adapter model
  Z->>W: Activate prepare task
  W->>A: Bind process/task and request analysis
  A->>A: Run shared core in serial queue
  A-->>U: awaiting_review, suggestions
  W->>Z: Complete prepare after retained result
  Z->>Z: Wait at reviewed-message catch event
  U->>A: Submit explicit review decisions
  A->>A: Validate and seal decisions, retain complete intent
  A-->>U: 202 running, Location execution
  W->>A: Read retained review-message intent
  W->>Z: Publish reviewed message
  Z->>W: Activate complete task
  W->>A: Bind task and request initial package
  A->>A: Check inputs, apply saved decisions, close ZIP, retain result
  W->>Z: Complete task after retained success
  W->>A: Report observed broker acknowledgement
```

## Start explicitly

Use the existing root startup instructions to build images and initialize validation profiles. The additional overlay changes the engine for **new uploads** and switches the worker from contract mode to real coordination. It requires a separate random worker secret; it supplies no fixed default.

From PowerShell, generate a secret compatible with Windows PowerShell and PowerShell 7:

```powershell
$workerSecretBytes = New-Object byte[] 32
$workerSecretRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $workerSecretRng.GetBytes($workerSecretBytes) } finally { $workerSecretRng.Dispose() }
$env:SODPUB_WORKER_TOKEN = [Convert]::ToBase64String($workerSecretBytes)

docker compose -f docker-compose.yml -f infra/docker/compose.zeebe.yml --profile camunda up --build -d api frontend worker zeebe
```

Keep the same secret available for subsequent Compose invocations, for example through a local untracked `.env` or your usual secret store. Never put it into a `VITE_*` variable, browser storage or the repository. The overlay can be combined with `-f infra/docker/compose.audit.yml --profile audit` to retain the existing optional PostgreSQL projection. Profile initialization remains a separate explicit step.

The standalone development configuration is:

| Process | Setting | Meaning |
| --- | --- | --- |
| API | `SODPUB_EXECUTION_ENGINE=zeebe` | Select coordination for new uploads; default `local` |
| API and worker | `SODPUB_WORKER_TOKEN` | Same separate random secret, 32–512 characters, no outer whitespace |
| Worker | `SODPUB_WORKER_MODE=zeebe` | Real adapter; default `contract` opens no broker connection |
| Worker | `SODPUB_WORKER_API_URL` | API base URL, default `http://localhost:8080`; Compose uses `http://api:8080` |
| Worker | `ZEEBE_GRPC_ADDRESS` | Broker address; Compose uses `zeebe:26500` |

For the local unauthenticated broker, the overlay explicitly disables OAuth/TLS on its internal Docker connection. Other deployments must supply their own broker authentication/TLS settings. Do not apply the local override to an externally exposed broker. Host published ports remain bound to loopback.

Changing the default engine does **not** migrate retained jobs. Local jobs continue locally. Retained Zeebe jobs wait for their original broker binding, even if new uploads have returned to local mode. Keep the worker credential and adapter available until those jobs finish. No automatic fallback or rebinding is performed.

## Ownership and retained state

One API process owns each data directory, mutation locks and the serial computational queue. The worker does not mount the API data volume; it calls the separately authenticated `/internal/sodpub/zeebe/*` endpoints. This is BPMN coordination, not distributed computation or a multi-API lease.

Each new Zeebe job retains a random correlation token in its private execution journal. The first valid prepare activation binds an exact process instance and prepare task key. Completion requires that binding, a retained review submission and one exact complete-task key. Zeebe keys remain decimal strings within the positive signed 64-bit range; they are never rounded through JavaScript numbers. A different process/task cannot take over the retained stage. Correlation tokens do not replace worker authentication and are omitted from public status/context artifacts.

Only a matching broker activation queues a Zeebe-controlled stage. Repeated activations share the same local execution ticket or observe its retained result. Completed stages return success without rerunning generation. An API pipeline failure stays failed until the operator confirms SODPUB's revision-bound retry; broker retry counts alone never authorize another computation. The same source/preparation/submission/implementation checks apply as in [local execution](durable-local-execution.md).

The worker requests up to eight active tasks per version-1 section and up to four per version-2 logical task, polls the API and extends active broker timeouts. The API still computes one job at a time. A failed API stage releases its broker activation with one remaining retry and a 30-second backoff; reactivation only re-observes failure until explicit SODPUB retry. A mismatched/invalid binding stops with zero broker retries and requires operator investigation in the broker. Explicit retained [pause/resume/cancellation](workflow-control.md) is now implemented separately for initial processing, with tests deferred. Generic broker-incident repair and process migration remain open.

Automatic approval also seals its actual decisions and crosses the reviewed-message boundary. It does not bypass the second broker task or pretend to be an independent human review.

## Message delivery and recovery

Start/review commands and exact stopped-process cancellation commands are derived from the checked execution journal rather than acknowledged only in memory. The worker reads pages of at most 100 job IDs and repeats the cycle while commands are still needed. One damaged journal is isolated as a recovery issue instead of suppressing other commands.

- A start uses a stable message ID and correlation key with **zero TTL**, after deployment. It remains requested until a prepare activation binds its process. Re-publication during an active instance is suppressed by broker correlation semantics. Zero TTL prevents a buffered stale start from spawning another instance when the current one ends.
- A reviewed message uses that process correlation key and a stable ID including the sealed submission hash, buffered for five minutes. It is repeatedly requested until a complete activation is bound. Early review submission can therefore arrive before the process reaches its catch event. An already-buffered duplicate (gRPC ALREADY_EXISTS) is treated as an expected repeated publication, without blocking other jobs or claiming correlation. No CSV values, decision bodies or machine credentials enter broker variables.
- Publication acknowledgement does not prove message correlation. Neither finite message deduplication nor this implementation establishes exactly-once business execution. In a narrow stale-command race, an extra broker process may exist; retained process/task binding refuses its computation and leaves it for operator inspection.
- API restart rechecks unfinished state and waits for matching broker reactivation instead of locally starting Zeebe work. Retained failed stages require explicit retry. Worker restart redeploys the unchanged adapter model, resumes subscriptions and reads current command intent.
- The broker now has its own `sodpub-zeebe` volume. This does not copy data from an existing broker container that was created without a volume; preserve any needed old broker data before recreating that container. Preserve it together with `sodpub-data`, using the same Compose project name. Losing broker state cannot be repaired by the API journal alone: restore a consistent broker backup or create a new upload. The tool does not recreate a previously bound process under another key.

The API does not wait for broker health at startup. Without a working bridge, accepted Zeebe jobs remain queued. They always use asynchronous upload/review responses, including callers that omit `Prefer: respond-async`. Existing local default callers retain their synchronous response contract.

## Explicit operator control

The subsequent [workflow-control increment](workflow-control.md) adds cooperative API pause, verified section restart and retained cancellation intent. A pause does not natively suspend Zeebe; matching activations cannot compute while the API remains paused. Cancellation preserves data and stops API computation before requesting cancellation of the exact bound process. Broker acknowledgement and NOT_FOUND remain different observations, and a late unbound activation of a cancelled job cannot start computation. Generic incident repair, migration and independent process tracing remain open. Runtime/race/recovery tests are deferred.

## Status and evidence

The workbench execution panel shows the selected engine, process/task keys, waiting state and received broker acknowledgements. The service dashboard shows the engine for new uploads, pending Zeebe jobs and a degraded execution observation when required worker/broker reports are absent or older than 45 seconds. A heartbeat distinguishes successful broker topology from success/error of the complete command-delivery cycle. A failed API command read or message transfer does not falsely assert that topology was unreachable. These are recent connectivity/control observations, not processing or permission guarantees.

API-generated packages contain `provenance/execution-context-initial.json` and `provenance/execution-context.json`, with source/code binding, coordinator, API computation ownership, public broker keys and any observations available at capture time. The latter captures the completion stage before its result and broker acknowledgement exist. Both enter the package checksums. CLI/evaluation calls without an execution context retain their existing behavior.

The existing `bpmn-run-log*.json` remains the core's **local computational step log**. The context explains its surrounding coordinator; it is not an independently queried Zeebe trace. The original package SHA-256 is retained after ZIP closure in execution state and is passed to the broker on success; it cannot be embedded as its own package hash.

After broker task completion is acknowledged, the worker reports that observation to the API/audit ledger. If this report is lost after broker success, the observation remains unknown; the worker does not fail an already completed task. No independent process-termination query is made. Package completion and broker acknowledgement remain separate facts. Later metadata/semantic editing, privacy approval, freeze, CKAN/piveau publication and their gates remain separate too.

## Verification boundary

The dated [implementation and compilation record](../research/zeebe-execution-implementation-2026-10-18.md) lists the completed static checks and explicitly deferred runtime work.

Core/API/worker builds, frontend type checking/production build and OpenAPI generation check static integration. Functional, broker, browser, restart, timeout, ambiguous-delivery and Docker tests are deferred at the maintainer's request. In particular, compatibility of the installed SDK with the pinned local broker and deployment of this BPMN model have **not** been exercised. Do not describe the adapter as validated equivalence with the old eight-task model or as production-ready.

Protocol decisions follow the official [Camunda message semantics](https://unsupported.docs.camunda.io/8.5/docs/components/concepts/messages/), [message events](https://docs.camunda.io/docs/components/modeler/bpmn/message-events/) and [SDK job interface](https://camunda.github.io/camunda-8-js-sdk/interfaces/zeebe_types.ZeebeJob.html). The installed SDK declarations/implementation were also inspected for exact keys, configuration nesting, duration conversion, worker completion and timeout APIs; this inspection is not a runtime test.
