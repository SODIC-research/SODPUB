# Connected dataset work areas: implementation record, 31 October 2026

Status: **Unreleased source implementation, runtime/browser checks deferred.** This increment implements the [dataset work areas](../architecture/workbench-areas.md) across existing editors, saved-draft navigation and workflow/handoff navigation. It follows the [activation-adoption increment](activation-adoption-implementation-2026-10-31.md), but changes no deployment controller.

## Source changes

- A bilingual metadata/semantics/publication navigator near the selected dataset heading, two expert-view tabs, area introductions and existing-editor return links.
- A small component-lifetime hook: optional editor groups mount on first completed-job entry, then remain mounted/hidden across area/mode changes until the dataset/access context changes. Metadata retains its initial behavior. This is in-memory continuity, not new durable draft storage.
- One destination resolver for ordinary saved drafts, workflow/handoff links and explicit area focus/scroll. Existing read-only/execution/review/approval/package/archive locations remain separate. No editor selection itself approves or submits work.
- Existing ontology/mapping/model/RDF/SHACL/composition editors moved to their own semantic area; object backup/public hosting/portal profile/CKAN/piveau editors moved to their own publication area. All original editors and source revisions remain.
- Cross-area dirty guards now include unsaved portal forms; each portal publisher respects the other publisher's unsaved form. Optional views have explicit hidden CSS and narrow-screen layout. Existing explicit RDF URL proposal uses its original guarded metadata handoff.

No backend/core function, API/schema, dependency, root npm script, environment, existing CI, Docker/Compose/Nginx configuration, licence/notices or release version is changed. No new test is written or run. New components/hook/navigation, browser flows, auth transitions, lazy reads, persistence/dirty-state behavior and portal operations remain unexecuted as verification.

## Source admission and verification boundary

The previously running normal development coordinator was polled and stopped through supported `q` control; its handle returned exit 0. Native inspection at **09:24:25 UTC** confirmed no Node processes, no listeners on 8080/5173 and no API owner/maintenance claims. Original source/documents and the prior development descriptor were retained privately before editing. No force kill, manual lock deletion or ownership recovery was used for this increment.

The first frontend type check completed with exit 0. A source review then separated action dirty guards from the ordinary workflow capability observation: clearing that observation when a publisher edits its own form would disable its own controls. The final source retains the observation and applies reciprocal/source/action barriers instead. This was a code-path review, not an executed browser test.

| Command | Observed UTC completion | Exit |
|---|---|---|
| `npm.cmd run build` | 31 October 2026, 09:31:15 | 0 |
| `npm.cmd run check` | 31 October 2026, 09:32:10 | 0 |
| Existing `exportOpenApiSpec.js docs/api/openapi.json` | 31 October 2026, 09:31:37 | 0 |

Builtin filesystem/crypto observation at 09:32:37 UTC checked 32 selected fingerprints and 3,504 distinct actual source/output files without byte/hash mismatches. All four component identities, source/output inventories and totals are consistent. The common source contains 1,124 files / 14,074,283 bytes, SHA-256 `c96ee5e6c120c74409745efb2282f0b4d6ac7cddcc3f092a55d49eb060e7c57c`. Relative to the preceding increment, three frontend source files were added, four changed and none removed; no API/core source changed.

Public OpenAPI bytes remain unchanged with the same eight queue kinds and no missing local schema references. Selected documentation links resolve. Package/lock/notices, existing Compose/Docker/environment/Nginx inputs and immutable 1.145.0 ZIP are unchanged. ZIP SHA-256 remains `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. Vite retains its nonfatal large-chunk warning. Original source, logs, copied build manifests and the builtin-only observation script are private under `data/implementation-workbench-areas-2026-10-31/`.

These are source/output observations only. No new component/hook/resolver, browser/fixture or feature endpoint was executed as verification. Functional/API/browser/Docker/recovery/empirical tests remain deferred by the maintainer to **23–30 November 2026**. Survey rankings still compare SODPUB with the other surveyed tools and are not inferred from this UI or internal suggestion order.

Final-window checks must cover actual initial optional-read admission, retained editor input on tab/mode switches, source/access changes, queued/busy operations, reciprocal publisher/source dirty guards, existing saved-draft and model/RDF/hosting/portal links, unavailable targets, delayed mounts, focus/reduced motion/keyboard behavior, localization, CSS hiding, metadata proposal transfer and the complete ordinary Node/Docker CSV-to-portal flow. Existing backend checks do not prove these browser outcomes.

## Normal development restoration

After build/type/specification observations, native inspection again confirmed no Node process/listener/owner/maintenance claim. The ordinary coordinated `npm.cmd run dev` was restored without ownership recovery or manual file deletion. At **09:34 UTC**, the three previously authorized existing GETs (`/health`, `/api/auth/config`, frontend `/`) each returned 200 once. The private descriptor records the actual coordinator/API/Vite process IDs and terminal control session. No new feature endpoint or browser was opened as verification. This ordinary restoration does not establish the new navigation or editor behavior.
