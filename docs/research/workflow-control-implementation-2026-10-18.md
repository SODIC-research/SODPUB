# Retained workflow control implementation, 2026-10-18

This Unreleased increment adds common operator control to local and Zeebe initial processing. Source version remains **1.144.2**. No existing user job was paused, resumed or cancelled while implementing it.

Implemented a separate durable bounded request history with intent/control revisions, named actor and rationale; cooperative application under the job lock; explicit paused/cancelled states; checked section restart; stopped-state recovery; and preservation of source, decisions and partial files. A finished package wins over a request arriving after the final stoppable checkpoint. Failed work is not misclassified as successfully paused, and cancellation remains terminal for that job.

For Zeebe, added retained exact-process cancellation commands and machine-only observations, with acknowledged cancellation distinct from NOT_FOUND under the worker credentials. Paused/late cancelled activations cannot schedule computation. These controls do not implement native broker suspension, generic incident repair, distributed ownership, process migration or rollback of portal transfers.

The bilingual execution panel, service counts, API/OpenAPI contracts, audit status validation and execution-context evidence were updated. Final package context records the current attempt/intent epoch and up to 25 retained execution/control observations; it omits private control actors/rationales and correlation tokens. Root README, architecture and implementation status distinguish the implemented source from deferred verification. See [workflow and limits](../architecture/workflow-control.md).

| Static command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds and generated OpenAPI passed |
| `npm.cmd run build -w @sodpub/api` | Passed after final stopped-state validation changes |
| `npm.cmd run build -w @sodpub/worker` | Passed |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and production Vite build passed, 162 modules |

No functional, regression, browser, broker, race, restart or Docker tests were added or run, following the maintainer's instruction. Compilation does not establish successful stopping, recovery or broker cancellation. The implementation remains one API process per data directory, with separate file/audit transactions and documented bounds on retained control/execution history.

The installed SDK cancellation interface and the official [Zeebe 8.5 cancellation RPC](https://unsupported.docs.camunda.io/8.5/docs/apis-tools/zeebe-api/gateway-service/#cancelprocessinstance-rpc) were inspected. NOT_FOUND remains an observation under current credentials, not independent proof of earlier cancellation or global absence. No broker request was sent.
