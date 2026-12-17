# Eight-task adapter implementation — 2026-10-23

Unreleased source implementation after finalized 1.145.0. The [architecture guide](../architecture/eight-task-zeebe.md) defines actual computation, task/receipt binding, review/recovery/control semantics, versioned worker deployment, compatibility and remaining scope.

Delivered source includes a version-2 BPMN process, eight real worker subscriptions, one-core-step API dispatch, ordered fixed task bindings, separate result/acknowledgement observations, per-active-task attempts, retained decision-barrier handling and an eight-entry bilingual workbench view. Report requires committed predecessors and invokes the real generation/archive finalizer. The version-1 model/worker path remains separate for retained bindings. No old binding is migrated, and local queue ownership remains the default.

Runtime contract metadata now describes both actual source adapters instead of obsolete simulated dispatch envelopes. Its version-2 schemas explicitly do not assert deployment or successful runtime execution. The older requirements-list property remains only as a deprecated checklist alias, with an explicit note that it is not an automatic test gate. Source-size observations now include the actual API executor, both bridges and the shared wire protocol.

Compilation outputs and prior API/worker source copies are retained under `data/implementation-eight-task-zeebe-2026-10-23/`. XML source inspection confirms process ID `sodpub_reviewed_pipeline_v2` and exactly eight distinct versioned service-task types in the declared order. XML parsing/counting and TypeScript compilation do not establish that Zeebe accepts or executes the model.

| Source check | Final result |
|---|---|
| `npm run build` | Exit 0 for core, API, worker and frontend; `build-final.log`. Existing Vite large-chunk warning remains. |
| `npm run check` | Exit 0 for all four workspace TypeScript checks; `typecheck-final.log`. |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | Exit 0. Generated activation schema has eight tasks and three version/operation branches; response uses `ZeebeStageObservation` and public v2 status has eight entries. |
| XML source inspection | `model-source-observation.json` records eight service-task types; no broker deployment was performed. |

PowerShell used `npm.cmd`. `openapi-source-observation.json` records inspection of the generated specification, not an HTTP execution test. The finalized 1.145.0 software source ZIP remains unchanged with SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

No unit, functional API/CSV, browser, broker, container, recovery or output-equivalence tests were run or added. In particular, no live worker was started, process was deployed or task was activated as part of this work. Previous two-stage and release verification does not cover this adapter. Outstanding verification includes source/model equivalence, all eight activations and named hashes, review barriers including automatic restart/resume, lost ready/ack responses, predecessor-key/order refusal, per-task recovery/explicit retry, stopped/terminal boundaries, queue handoff timing, old-v1 jobs, mixed-version refusal, browser completeness/unknown states and unchanged publication gates.

The prior normal development coordinator was confirmed live and stopped with `q`; API ownership was released cleanly. No offline recovery was performed. One normal `npm run dev` session was restored after compilation. At **2026-10-23 19:32:08 UTC**, verified API PID **13348** was a direct child of coordinator PID **19120**, under PTY control session **91708**. Health, authentication configuration and frontend each returned HTTP 200. `development-availability.json` retains the observation; `data/local-development/current.json` holds the current `q` control record. Do not force-kill the coordinator. These are availability observations only; no CSV, worker startup, live deployment/activation, browser, interruption, container or portal scenario was executed.
