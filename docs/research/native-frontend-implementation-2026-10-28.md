# Native frontend implementation — 28 October 2026

Unreleased compiled-frontend serving with Node built-ins, one fixed API upstream, same-origin runtime selection and cooperative file/proxy/listener stop. See [operation and limits](../architecture/native-frontend.md). Vite development, Nginx Docker hosting and finalized **1.145.0** remain separate.

Actual ordinary-dev PTY **63961** was polled live, then sent supported `q` and carriage return. It exited **0**, reporting API/frontend stopped and ownership released. Known children and owner/maintenance/restore markers were absent before edits. Selected originals/stop evidence are retained privately in `data/implementation-native-frontend-2026-10-28/`. No force kill, recovery, manual claim cleanup or live API/core source edit was used.

Implemented: `server.mjs`, `serverFiles.mjs`, server-only strict JavaScript typechecking, public runtime placeholder, browser helper and classic pre-module/main API-base wiring. Existing frontend build/typecheck scripts include the new configuration; no dependency/npm alias is added. Runtime MJS files are selected source, not additional emitted bundles; distribution files remain the frontend output group.

Fixed co-located public serving, strict origin/header rules, bounded streamed uploads/downloads, frontend-only health, unsupported-upgrade closure and actual file/proxy task settlement are source-connected. The browser override accepts only a known-schema empty same-origin base, with a null Vite/Nginx placeholder retaining the existing build default. No key is included.

The agent has not started the native server or run its new option/filesystem/static/proxy/lifecycle helpers, browser workflow/fixture/CLI or Docker/recovery path as verification. The standalone frontend typecheck and first complete build passed. A subsequent source correction keeps repeated stop signals handled until actual task drain, beyond listener close; its final build/check records are retained separately. Generated HTML/copied public configuration were read as files. Compilation/markers/intended commands are not functional outcomes. Ordinary development restoration and independent user interaction are not classified as native-server tests.

## Deferred verification inventory

| Area | Later direct evidence required |
|---|---|
| Start/configuration | Defaults/flags, fixed public build/index hook, invalid/busy host/port/origin, native override and unchanged Vite/Nginx defaults |
| Browser/auth | Actual render/navigation/accounts/roles, source/context behavior, uploads/polling/metadata/RDF/ZIP downloads, script load/cache and existing workbench continuity |
| Files | MIME/HEAD/cache/deep navigation, absent assets, decoded/dot/linked/changed paths, empty/large files and fixed-root boundaries |
| Proxy | Query/method/auth headers, length/chunking/backpressure, early backend responses, binary/error/redirect/encoding results, no duplicate writes/retry, TLS/IPv6/unavailable origins |
| Lifecycle | Client/backend aborts, slow headers/body/client/upstream, admission limits, actual file/socket/task completion, protocol switches, stop during each phase and independent API work |
| Deployment | Native Node hosts/preserved layouts, actual source/output/candidate identities, Nginx/Docker build, real TLS/accounts and portal handoff |

These are future direct checks, not executed fixtures or successful outcomes. Verification remains **23–30 November 2026**. No survey ranking or whole-tool completion is inferred.

## Completed build/static observations

- Final full build completed **2026-10-28T15:17:56.9074930Z**, exit **0**; all-workspace type/syntax check completed **15:18:55.2781999Z**, exit **0**; existing OpenAPI export completed **15:14:49.8916846Z**, exit **0**. The last source correction was frontend-only. Node syntax-only checks of both server MJS files and the public runtime JS completed at **15:18:26Z**, all exit **0**. Neither `node --check` nor the JavaScript compiler executes those modules. The first full build/check logs are retained separately; Vite retains its existing large-chunk warning.
- A private filesystem/crypto-only recorder imported no product function/guard. It retained **27 selected file fingerprints**, **two runtime source files and three distribution files**, all four full build-manifest copies and the public frontend summary. It hashed **3,216 distinct actual source/output files**, with no byte/hash mismatches and consistent source/output totals, inventory digests and component identities.
- Selected common source: **1,040 files / 13,302,402 bytes**, SHA-256 **`be1bbf18092bab0a953fba33664a0245a8dca9e493b383924d194187b9893eac`**. Outputs: API **2,121 files / 12,543,775 bytes**; worker **1,527 / 8,075,997**; frontend **34 / 2,095,114**; monitor **20 / 76,361**. The selected-source delta is exactly five new frontend files and changes to frontend index/main/package scripts. No API/core source entry changed or was removed; API/worker/monitor output hashes remain those of the preceding build.
- Generated HTML contains the runtime-script tag and a deferred module entry; the copied public placeholder and bundled browser entry contain the schema marker. All four selected option/help markers occur in server source. These are text/file observations, not a browser/CLI execution or validation of load-order/proxy behavior.
- The API specification is byte-unchanged with no missing local schema reference; guide/research/delivery links resolve. Root package/lock, four Dockerfiles, default Compose, selected optional overlays and `.env.example` are byte-unchanged. Only the existing frontend build/typecheck script values were extended; no alias/dependency was added. All six versions remain **1.145.0**. The immutable original source ZIP still has SHA-256 **`0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`** and was not rebuilt/published.

## Ordinary development restoration

Fresh native inspection before restart found no Node process, no 8080/5173 listener and no API-owner/maintenance/restore marker. Root/API dotenv files were absent and named portal monitoring was disabled. Ordinary coordinated `npm run dev` started as actual PTY **46716** and reached `Ready`, using the existing Vite/API development path. Native observation at **2026-10-28T15:23:33.0858268Z** matched coordinator **11132**, API **3688**, frontend **19488**, actual parent relationships/listeners and owner **`75813489-3876-45e5-b005-2d6bfa5624e1`**. The stopped predecessor record was retained and the local record now names this actual control session for supported `q` shutdown.

Exactly the three already allowed GETs were made: `/health`, `/api/auth/config` and frontend `/`, all HTTP **200**. The latter returned the Vite development page, not a new native-server response. No browser/JavaScript was driven by the agent for verification. The new native server was not started. No executable API/core source was edited after startup. The private static recorder is rerun after the ordinary core rebuild and documentation changes. Actual native serving/proxy/browser/platform behavior and whole-tool completion remain unproven.
