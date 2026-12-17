# Demand-scoped insight loading: implementation record, 31 October 2026

Status: **Unreleased source implementation; runtime/browser checks deferred.** This implements the [generic workbench report loading workflow](../architecture/insight-loading.md), following [work area integration](workbench-areas-implementation-2026-10-31.md). Finalized 1.145.0 remains immutable.

## Source scope

- Replace the inline unbounded fetch/`response.json()` hook with a separate contextual hook and client reader. Bind URL/header/revision during render, abort obsolete work, check context after decode and never display an old successful response as the new request's state.
- One instance-scoped three-active/sixteen-waiting FIFO, cooperative queue-inclusive deadline, bounded JSON body collection, strict content/status/redirect handling and full task/reader settlement before idempotent token release.
- Actual demand mapping for steward, overview, evidence, quality, review, graph, readiness and research views. Saved publication metadata retains its completed-job read; unrelated clients/root polling remain separate.
- Bilingual per-request state/count/timestamp display and explicit dirty/busy/pending-guarded refresh. Queued metadata is also loading for its editor. No new score, automatic retry, mutation, approval or backend readiness policy.

The new pool, reader, hook, component and view transitions were not invoked as verification. No new tests are written or run. Functional/API/browser/Docker/recovery/empirical testing remains deferred to **23–30 November 2026**, including the complete scientific tool-comparison ranking workflow. Compilation and source observations do not establish runtime correctness or performance improvement.

## Development and verification boundary

The actual development terminal was stopped with supported `q` control and returned exit 0. Native observation at **09:37:24 UTC** confirmed no Node processes, no listeners on 8080/5173 and no retained owner/maintenance claim before edits. Source/docs and the prior development descriptor were copied privately. No force kill, owner recovery or claim deletion was used.

The first frontend type check completed with exit 0. Final retained command observations:

| Command | Observed UTC completion | Exit |
|---|---|---|
| `npm.cmd run build` | 31 October 2026, 09:43:04 | 0 |
| `npm.cmd run check` | 31 October 2026, 09:44:15 | 0 |
| Existing `exportOpenApiSpec.js docs/api/openapi.json` | 31 October 2026, 09:43:42 | 0 |

Builtin filesystem/crypto observation at **09:44:39 UTC** checked 32 selected fingerprints and 3,508 distinct actual source/output files without byte/hash mismatches. All four build identities, source/output inventories and totals are internally consistent. Their common source contains **1,128 files / 14,088,187 bytes**, SHA-256 `54187fb7b04c44977d6d30d482a58266f625c3422d30f22891dcf6192471f372`. Relative to the preceding increment, four frontend modules were added, three source files changed and none removed. No API/core source changed.

Public OpenAPI bytes are unchanged, with the same eight queue kinds and no missing local schema references. Selected documentation links resolve. Package/lock/notices and existing Compose/Docker/environment/Nginx inputs are unchanged. The immutable 1.145.0 ZIP still has SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. Vite retains its existing nonfatal large-chunk warning. Original source/docs, logs, copied build manifests and builtin-only observation script are private under `data/implementation-insight-loading-2026-10-31/`.

These observations establish source/output consistency only. They execute no new client pool/reader/hook, response constructor, business guard, example or browser flow. No backend/core function, public API schema, dependency, root script, CI definition, environment, Compose/Docker/Nginx configuration, licence/notices or version is changed.

Final-window obligations include every demand group, hidden/retained editors and ordinary summaries, context changes before/after asynchronous reads, reentry, cancellation/timeout/overflow without extra tokens, body/content/redirect/error bounds, cooperative cleanup, metadata/portal dirty and capability behavior, explicit reload, localization, accessibility and normal Node/Docker source-to-portal operation. Other panel/client requests remain outside this pool; no whole-browser memory or hard process/network cancellation guarantee is asserted.

## Normal development restoration

Before restart, native inspection again confirmed no Node processes/listeners or API owner/maintenance claims. Ordinary coordinated `npm.cmd run dev` was restored without recovery or manual claim removal. At **09:46 UTC** the three previously authorized existing GETs (`/health`, `/api/auth/config`, frontend `/`) each returned 200 once. Actual coordinator/API/Vite process IDs and terminal control session are recorded privately. No new report endpoint, client pool/hook or browser was exercised as verification; this restoration does not establish the new read-flow behavior.
