# Real two-stage Zeebe adapter implementation, 2026-10-18

This Unreleased increment addresses the orchestration gap without splitting the shared core into eight independently recoverable tasks. Source version remains **1.144.2**. No release, deployment, study execution or live portal operation was performed.

## Implemented source

- A shared typed API/worker wire contract and separate executable `sodpub_reviewed_pipeline_v1` BPMN model: message start, real preparation task, retained reviewed-message catch, real completion task and end.
- Optional per-job Zeebe selection in the durable execution journal; exact positive int64 process/task keys as strings, private correlation binding and fail-closed disagreement handling. The existing one-process API queue remains the sole computational/mutation owner.
- Derived retained start/review intent, paginated machine-only commands, separate worker bearer authentication, activation/observation, and reports after broker completion acknowledgement. Existing browser roles/tokens cannot stand in for the machine credential.
- Real worker handlers that request core processing, await retained results, extend broker task timeouts and observe prior success on redelivery. Broker retries do not reset failed API computations; explicit revision-bound SODPUB retry is still required.
- Review continuation for both submitted and explicitly automatic policies; no local fallback when a broker-controlled job loses its bridge. New Zeebe jobs always respond asynchronously; local synchronous defaults remain supported.
- Execution-context package artifacts distinguish selected coordination from the local core step log. Public status omits private correlation tokens and distinguishes package completion from observed broker acknowledgement.
- German/English workbench status and service observations, explicit Compose activation, persistent broker volume and removal of the worker's shared API-data mount.
- Root README, implementation status, architecture, local execution/Docker guides, changelog and generated OpenAPI updated. [The operation guide](../architecture/zeebe-execution.md) documents credentials, activation, recovery boundaries and message semantics.

## Static verification

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds and OpenAPI generation passed |
| `npm.cmd run build -w @sodpub/worker` | Worker TypeScript build passed against the installed SDK |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and production Vite build passed, 162 modules |

No functional, regression, browser, broker, database, restart or Docker tests were added or executed, following the maintainer's instruction to defer them. Static compilation does not establish successful deployment of the BPMN model, working message correlation, failure recovery or SDK/broker runtime compatibility.

The installed SDK declarations/source were inspected for constructor configuration, exact key types, duration-to-millisecond conversion, task completion/failure and timeout extension. Message-design decisions were checked against official [Camunda message concepts](https://unsupported.docs.camunda.io/8.5/docs/components/concepts/messages/), [BPMN message events](https://docs.camunda.io/docs/components/modeler/bpmn/message-events/) and [SDK job documentation](https://camunda.github.io/camunda-8-js-sdk/interfaces/zeebe_types.ZeebeJob.html). Those checks support the implementation choice and do not replace tests against the pinned broker.

A subsequent same-day [workflow-control increment](../architecture/workflow-control.md) adds retained pause/resume/cancellation and exact broker cancellation observations. The limits below describe this original adapter increment; the follow-up does not establish broker incident repair, migration or runtime verification.

## Remaining limits

The older eight-task BPMN/dispatch contracts remain separate simulated scaffolding. This adapter is neither eight independently implemented task workers nor distributed computation, independently verified broker trace capture, broker-state-loss reconstruction, business cancellation/incident/migration tooling or validated equivalence. One API process owns each data directory. Metadata, semantic modeling, privacy, freeze and portal publication keep their separate existing gates. Missing post-success broker-acknowledgement observations stay unknown; no independent process-end query was implemented.
