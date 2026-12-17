# Initial computation process implementation — 6 November 2026

Scope: Unreleased source after finalized **1.145.0**, implementing the [API-owned initial computation boundary](../architecture/initial-computation.md). This is an architecture implementation record, not runtime equivalence, performance, interruption, Docker or empirical evidence. Functional/API/browser/container/recovery tests and cross-tool survey rankings remain deferred to **23–30 November 2026**.

The previous state ran initial core stages inside the API process. New managed intents now select a private child per local section or individual version-2 Zeebe activation. Existing ownership, queue, job locks, control journal, receipt admission, review sealing and package acceptance stay in the API. The child runs existing core stages and waits for acknowledged checkpoints/progress. It returns task/preparation/completion summaries rather than the full human preparation result.

Three new core modules separate the pure protocol/public projection, Node driver and private child entry. `PipelineExecutionContext` carries the selected child runtime while retaining the API ownership descriptor. The API captures the compiled-core digest from its original implementation-fingerprint read, requires that expected digest on lifecycle observations and injects it into the child's context. Child disk comparisons occur before computation and before success reporting; they do not attest loaded modules or executable dependency closure.

Existing execution status and audit use an explicit whitelist that excludes private stderr tail bytes. The normal workbench adds neutral bilingual retained-process details. The generated API schema adds `InitialComputationStatus` and optional fields on `JobExecution`, with no new route. The selected software metrics include all three moved/new computation modules rather than hiding the process code from their scope.

Local raw evidence is retained under `data/implementation-initial-computation-2026-11-06/`. Before copies cover the previous existing modules, catalogs and documents; hashes/build inventories and compiler observations describe selected source/output bytes only. They must not be relabelled as function execution or measured responsiveness.

## Lifecycle and limits retained in source

- Exact private request/controller/job/operation/task binding, fixed interpreter entry and arguments, PID/version/platform/architecture readiness checks.
- API job lock retained until actual child close and serialized parent callback writes finish. No forced process exit, kill or unreference.
- Child old-space request 1024 MiB, startup readiness 60 seconds, at most eight pending callbacks, 1 MiB progress, 129 MiB result and 16 KiB private stderr tail. These do not bound total process/API RSS or all IPC allocations.
- Existing parent interruption errors survive callback refusal; normal child completion/failure unwinds before natural exit. The driver has no whole-computation deadline or hard cancellation. The existing API shutdown timeout can still force parent exit and leave a child; claim recovery requires all children to be stopped, and a timed-out stop is not a clean shutdown.
- New intent marker required for current managed computation. Historical journals and the explicit legacy-review fallback remain distinct; current code equality is still required for replay.
- Private process observation stays in job-root `execution.json`, outside the generated output package. Public process metadata is historical observation, not a fresh liveness or approval claim.

## Verification still required

No new child process, protocol guard, marked job, RPC callback, task result or failure/recovery path has been executed as a product test. Compiler/type/source observations will be recorded separately below. Ordinary dev startup/readiness observations cover only the existing service readiness paths; they cannot establish that this boundary works.

The final window must cover fresh/reused/partial preparation and completion, human/automatic review, actual receipt and ZIP equality, local/Zeebe versions, current/legacy routing, pending callbacks at shutdown, process/IPC failures, stderr/resource limits, code replacement, parent death, orphan computation, offline recovery and Docker/Windows lifecycle. Browser continuity, actual API responsiveness and complete deployment reproducibility remain unverified.

The full dissertation tool goal remains open. This increment does not supply comparative rankings, scientific validity, real-portal acceptance or a new version/release artifact.

## Observed compiler and source evidence

- **12:11:45–12:12:59 UTC:** full `npm.cmd run build` exited **0**. A later correction changed only the newly added German process-detail heading; **12:13:35–12:14:18 UTC**, the frontend build and existing all-component identity exporter also exited **0**. API/worker/monitor output hashes remained identical across that correction.
- **12:14:58–12:15:54 UTC:** `npm.cmd run check` exited **0** across all five workspaces. The existing compiled OpenAPI exporter exited **0**, adding only `InitialComputationStatus` and modifying `JobExecution`; no paths were added/removed and all local schema references resolve.
- Installed TypeScript source-AST inspection compared **seven existing API call targets**, preserving their complete retained direct call expressions. The child delegates to those same seven targets. **Eleven existing algorithm/stage/review/finalization modules** match the immediately preceding source inventory byte for byte. All seven outer driver settlement expressions occur inside its child-close handler. These are lexical/module observations, not runtime order or output equivalence.
- Both language catalogs retain their previous entries and add the same **seven** `execution.compute.*` keys. The inspected public projection excludes `tailBase64`; stderr metadata is selected explicitly. Raw inspection of the actual existing development data directory found no retained execution journals or new marked work before restoration.
- **12:16:06 UTC:** all four source/output inventories match **3,819 distinct actual files**. Common selected source: **1,243 files / 14,932,174 bytes**, SHA-256 `258495b43947d337b99663990cc699da4c6794c0815f302144f766f51de64ff5`. Against the preceding locale increment: **three added / eight changed / zero removed** source entries. Forty-two selected file fingerprints, manifest identities, group hashes, lengths and totals agree. All documentation links checked by the raw observer exist.
- Root/dependency metadata, six version declarations (**1.145.0**), license/notice, selected Docker/Compose/environment files and `infra/docker/frontend.conf` remain unchanged. The original source ZIP remains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`; no replacement release archive was created.

## Ordinary development restoration

The previous development session had stopped cleanly. Fresh native process/listener observations and the actual `.api-owner.json`, `.api-owner-maintenance.json` and `.api-restore-in-progress.json` paths showed no running owner or retained startup barrier before restoration. No claim recovery/deletion or force-kill was needed.

Normal `npm.cmd run dev` was restored with terminal **40258**. At **12:18:42 UTC**, the native observation showed API PID **15572**, frontend PID **14012**, the current API ownership record and listeners on **8080/5173**, with no maintenance/restore barrier. Exactly three existing GET observations returned **200**: `/health`, `/api/auth/config` and frontend `/`. They do not invoke the new computation child or establish functional/browser acceptance. `data/local-development/current.json` retains the current coordinator/owner and supported `q` stop handle.

The subsequent raw post-start record rechecks all preserved manifest/source/output bytes and selected fingerprints; only this research note is allowed to change after the baseline observation. Its actual result is retained separately under the local evidence directory and must be consulted for current byte agreement. A retained process observation remains historical rather than continuous liveness evidence.
