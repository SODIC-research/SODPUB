# Selected-language loading — 6 November 2026

Status: Unreleased connected implementation; functional/browser/Node/Docker verification deferred. The [locale guide](../architecture/locale-loading.md) describes the current loading contract and compatibility boundary. Finalized 1.145.0 is not repackaged.

## Identified gap and connected change

A source-only static import traversal from the main frontend reached 114 local source files / 1,045,382 bytes. Sixty translation-related files accounted for 661,159 of those source bytes. This is declared local source size, not emitted code, browser requests, transfer cost or memory use. The preceding compiler build still emitted a 985.35 kB main entry (279.21 kB gzip) after workbench-domain modularization.

The German/English definitions now live in two separately imported authoritative grouped catalogs. Existing 62 text-module APIs remain through compatibility references, with no second literal text copy. Shared theme and semantic-term expressions retain their controlled metadata sources and method. English must satisfy the German string-valued catalog shape at compilation. Current status/operation consumers use selected cached groups rather than eager bilingual compatibility imports.

The public bootstrap waits for the selected language before mounting authentication/application. Normal language controls load asynchronously, keep the previous language/forms while pending or failed, and commit only the latest current selection. Existing successful-selection persistence and document-language handling remain. Cache/pending state contains only public catalog modules; no account, dataset, request header or approval input is added. No automatic page reload, action retry or input restoration is inferred. A first-boot failure offers an explicit manual reload before application forms mount.

Source review moved the loaded public language controller outside the authentication gate before finalization: an account-driven application remount must not restore the original bootstrap language over the user's later selection. Account/job state remains below the original gate. This is a source-level lifecycle correction, not an executed account-switch check or cross-tab synchronization feature.

Returning to the currently rendered language also explicitly commits that selection, as well as invalidating older responses: a different successful choice may already be queued before React renders it. Final-window rapid-switch checks must include this queued-commit interval, not only an outstanding network import. No scheduling case was executed to verify it here.

Synchronous `createTranslator`/translation getters now require prior explicit language loading. Normal frontend and existing status views follow that contract; external/standalone renderers must adapt their setup. Compatibility object imports can still load both languages. The change does not claim every inline bilingual label or the independent local help knowledge has become selected-language code.

## Source observations

The same development coordinator was inspected and then stopped through its supported `q` command with exit code 0. Native observations confirmed no Node processes, API/frontend listeners, owner, maintenance gate or restore barrier before source edits. A normal coordinated source reload visible before the stop was not mistaken for permission to start a second API. No forced termination or manual claim removal was used.

Private before copies and source observations are retained under `data/implementation-locale-loading-2026-11-06/`. Source-AST comparison preserved the effective ordered literal values in all 62 groups for both languages, including nested status objects and the composed-operation spread. Complete dictionary comparison retained 3,233 literal entries per language plus three symbolic positions for unchanged generated theme/term/context spreads. These symbolic positions are not counted as actual runtime translation keys. The only added literal keys are `locale.loading` and `locale.failed` in each language. Shared theme and semantic generator expressions match their originals in source; no generator or loader was called for this comparison. The four migrated status/operation consumers retain all 327 original JSX tag/attribute observations and all 68 hook expressions. Source wiring places the public language controller above the original authentication gate.

The new loader, bootstrap and selection hook are source-connected, not exercised through a browser. Source/type evidence does not establish import timing, race behavior, hook scheduling, request deduplication, editor preservation or recovery. Existing selected-source metrics now include the moved catalogs, helper, types, bootstrap and selection hook instead of hiding the moved definitions behind short compatibility files.

The narrow frontend typecheck, full workspace build, final workspace typecheck and existing compiled OpenAPI exporter completed with exit code 0. A subsequent frontend-only build plus common identity refresh also completed with exit code 0 after the final selection correction. Its only source change against the preceding complete build was `apps/frontend/src/useLocale.ts`; API/worker/monitor compiled outputs were byte-identical to that complete build. The final frontend build covered 386 modules in 4.54 seconds.

| Compiler output | Uncompressed | Compiler gzip estimate |
|---|---:|---:|
| Main entry | 362.28 kB | 112.35 kB |
| German catalog | 346.88 kB | 95.30 kB |
| English catalog | 309.99 kB | 84.31 kB |
| Workbench shell | 191.42 kB | 46.28 kB |

The previous 985.35 kB entry is not the complete current page cost: startup additionally needs the selected language and any requested shared/domain code. No frontend chunk-size warning was emitted in this final compiler output. This is compilation/code partitioning evidence, not measured browser transfer, speed or memory.

Source-AST inspection of all 35 emitted JavaScript files matched their actual byte proofs to the frontend output inventory. Both language chunks and all four workbench domain chunks remain outside the entry/workbench static import and initial HTML module-preload closures, and remain dynamically reachable. Neither language statically depends on the other. No emitted code was imported or executed for this observation; actual browser selection/preload/cache behavior remains unverified.

At **09:09:54 UTC**, raw filesystem/crypto inspection covered 3,807 distinct actual source/output files, 102 selected fingerprints, one directly changed compiled core-writer module and all four build manifests. The common source identity was `0bfc1add25d70e96bb19da0c2b8a73cfb926d87213b04b8d1d5f1a2ceb99e532`, covering 1,240 source files / 14,893,178 bytes. The immediate delta was 6 added / 69 changed / 0 removed source files; the single core change extends selected-source metrics, with the remaining changes in the frontend. All identity/group hashes, actual byte proofs, entry lengths and totals matched. Local documentation links and API references resolved. OpenAPI bytes were unchanged, with no added/removed path or added/modified component.

All six package versions remain 1.145.0. Package/lock, Docker/deployment files including `infra/docker/frontend.conf`, license/notice and the finalized source ZIP remain unchanged. The ZIP retains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No new product language loader, translator, metadata generator, hook, bootstrap, editor, browser/API/Node/Docker operation was invoked as a test. Existing compiler/specification metadata initialization is separate from executing these frontend functions.

## Final-window acceptance

Ordinary `npm.cmd run dev` was restored after a fresh native absence observation. At **09:14:56 UTC**, control terminal `86145` owned coordinator PID 19824, API PID 18928 and frontend PID 7296; owner ID was `2ac9debf-e029-4206-8dfa-72692d544b65`. Native ancestry/listeners/ownership agreed; maintenance and restore barriers were absent. Exactly one GET each to existing `/health`, `/api/auth/config` and frontend `/` returned 200. This observes ordinary development readiness, not browser execution of language loading. The supported stop handle is retained privately in `data/local-development/current.json`; later ordinary source reloads can replace the API child PID.

During **23–30 November 2026**, exercise cold/warm DE and EN boot, existing preference keys, initial asset failure/manual recovery, successful/failed/pending switches and rapid repeated/cancelled choices. Check actual text, generated labels, dictionary/compatibility imports and standalone translator setup. Confirm that authentication/API/job context changes, dirty metadata/model/portal/review forms and existing draft navigation stay correct. Test missing/stale asset URLs through ordinary dev, native serving, Docker and gateway upgrades. Measure total requests, transferred/compressed bytes, interaction latency and memory independently of compiler chunk figures.

The complete tool, real portal acceptance and scientific comparison remain open. This work supplies no ranking or empirical effectiveness result.
