# Deferred workbench domain modules — 6 November 2026

Status: Unreleased source implementation; functional/browser/runtime verification deferred. The [work-area guide](../architecture/workbench-areas.md#deferred-domain-modules) describes the user-visible behavior and limits. Finalized 1.145.0 remains unchanged.

## Technical gap and connected implementation

The previous workbench already separated metadata, semantics and portal tasks in navigation and retained visited forms. Its eighteen core editors still used eager static imports from one large insight entry. The immediately preceding Vite build reported a 714.08 kB insight chunk (165.81 kB gzip), alongside a 985.01 kB entry chunk. Those compiler figures do not establish actual browser transfer, interaction latency or memory use.

Four domain modules now re-export the existing review, metadata, semantic and publication components. Stable module-scope React lazy definitions resolve those original exports; no new editor proxy, business endpoint, confirmation, data transformation or publication workflow is introduced. Existing properties, keys and callbacks remain at their original call sites in the shell. The metadata response import is type-only, so it does not retain an eager runtime import of that editor.

Existing review/completed-job and first-area-entry conditions still control actual mounting. Visited semantic/publication forms remain mounted and hidden on later navigation. Pending module loads use local translated Suspense fallbacks. Local error boundaries show a plain failure message, without automatic reload, repeated domain request or assumed input restoration. A failed subtree may be unmounted and lose unsaved local state; other areas and existing saved drafts remain separate recovery scopes.

Workflow/draft target wrappers remain inside their domain loading boundary. The existing bounded mutation observer waits for actual mounted targets rather than finding an empty target placeholder during a pending import. Explicit area navigation can still focus the visible area/loading heading. A later module completion does not turn an already expired navigation observation into success.

Module code caching is separate from job/account data. No request headers or dataset inputs are retained by the new export modules. Root dirty/access guards, original editor context keys and business/authorization/revision controls remain. Existing API report loading, evidence profile choice, actual CSV decisions and portal action admission are unchanged.

## Source and compilation observations

The original development terminal was inspected through its still-live control handle. A coordinated API reload had replaced its earlier API PID; a fresh native observation confirmed the replacement rather than starting another process. The same coordinator was then stopped through `q` with exit code 0. Native observations confirmed absence of Node processes, API/frontend listeners, ownership, maintenance and restore barriers before editing. No forced termination or manual claim removal was used.

Immediate before copies and private observations are retained under `data/implementation-workbench-modules-2026-11-06/`. Source-only TypeScript AST comparison preserved all **452** original JSX opening/self-closing tag and attribute observations, all **62** hook call expressions and all **125** ternary conditions. It matched all **18** original default import targets to the four new re-export modules and their lazy definitions, with no remaining eager selected-editor default import. This is static source preservation, not rendered behavior, complete semantic equivalence or recovery acceptance.

The frontend narrow typecheck, complete `npm.cmd run build`, workspace `npm.cmd run check` and existing compiled OpenAPI exporter completed with exit code 0. Vite built 443 modules in 5.37 seconds. Its emitted chunks were:

| Emitted JavaScript | Uncompressed | Gzip |
|---|---:|---:|
| Workbench shell | 191.29 kB | 46.23 kB |
| Review module | 17.68 kB | 5.34 kB |
| Metadata module | 53.18 kB | 14.05 kB |
| Semantic module | 329.27 kB | 75.21 kB |
| Publication module | 108.19 kB | 25.97 kB |
| General entry | 985.35 kB | 279.21 kB |

The former 714.08 kB workbench chunk is split across domain/shared output rather than eliminated from the complete application. The entry remains large and the chunk-size warning remains. These compiler figures do not measure actual browser requests, latency or total page cost.

An additional source-AST observation of all 30 emitted JavaScript files matched their actual byte hashes to the frontend output inventory. None of the four emitted domain modules occurs in the entry's static import closure, the workbench shell's static import closure or the initial HTML-module-preload closure; all four are reachable through dynamic imports. This verifies emitted import structure without importing code or exercising browser scheduling, preload execution, cache or failure behavior.

At **08:11:37 UTC**, raw filesystem/crypto inspection covered 3,796 distinct actual source/output files, 34 selected fingerprints and all four build manifests. Their common source identity was `92e49ddc5fa5c77824742cb659770bb74c71c29affc5ee4f33765010d39322b4`, covering 1,234 source files / 14,861,037 bytes. The immediate delta was 5 added / 2 changed / 0 removed source files, all in the frontend. Identity/group hashes, file proofs, entry lengths and totals matched. API/worker/monitor output bytes were unchanged. All nineteen German/English work-area text keys matched; all inspected local links/API references resolved. OpenAPI bytes were unchanged, without added/removed paths or added/modified schema components.

All six package versions remain 1.145.0. Package/lock, Docker/deployment files including `infra/docker/frontend.conf`, license/notice and the finalized source ZIP remain unchanged; the ZIP retains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No new module loader, component boundary, render, editor interaction, browser sequence or functional/Node/Docker feature was invoked as a test. Compilation and the existing specification exporter do not establish any claimed user flow.

## Final-window acceptance

Ordinary `npm.cmd run dev` was restored after a fresh native absence observation. At **08:14:55 UTC**, control terminal `46197` owned coordinator PID 11204, API PID 17028 and frontend PID 20236; owner ID was `8f13a7f7-9d6c-41f0-a38d-70e84e4b7d58`. Actual ancestry/listeners/ownership agreed; maintenance and restore barriers were absent. Exactly one GET each to existing `/health`, `/api/auth/config` and frontend `/` returned 200. This observes ordinary development readiness, not loading/rendering the new modules in a browser. The supported stop handle is retained privately in `data/local-development/current.json`; later ordinary source reloads can replace the API PID, so current native ownership remains authoritative.

During **23–30 November 2026**, exercise first/cached opening of each domain, classic/paged review transitions, metadata defaults, first optional area entry, retained dirty forms, job/API/account changes, saved draft and workflow navigation, module/asset failure, slow completion beyond navigation deadlines and explicit manual recovery. Verify that import/render failure does not cause a repeated mutation or false completion, and confirm the stated failure/input limits. Measure actual requests, transfers, interaction latency and memory separately from compiler chunk sizes. Check ordinary dev, built native serving and Node/Docker/gateway upgrade delivery with old page/chunk references.

The complete tool, portal acceptance and scientific comparison remain open. No survey ranking or effectiveness finding follows this modularization.
