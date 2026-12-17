# Resumable semantic modeling — implementation record

Date: 2026-10-20. Local source remains **1.144.2 / Unreleased**. The maintainer prioritizes technical completion and continues to defer functional tests and the actual empirical study. This record describes source integration, not verified browser/recovery behavior.

## Implemented increment

- Extend the common workbench draft registry from three to six kinds, adding `row-model`, `child-model` and `child-relation`. Reuse account/installation owner routing, exact source/checkpoint comparison, latest-request reconciliation, private bounded storage, tombstones and separate value-free audit events.
- Add shared core editor-input types and structural guards for identity/class choices, conditional expressions, child hierarchy/presence/literal forms and primary/child relationships. Preserve unfinished strings, ordered columns/expressions, `-1` choices, empty rule objects and invalid finite bounds. Refuse unknown fields, malformed operators, excessive shape/size and non-finite values. Do not call domain normalization to turn draft fields into accepted evidence.
- Reuse actual current row-model and child/relationship options revisions. Add internal already-locked option readers so checkpoint source comparison and record writes share one job lock without nested acquisition. Validate column indexes, available primary class selection and retained editing-key identity before storing.
- Connect server checkpoints and exact-job JSON resumption to the three German/English modeling editors. Expose actor/rationale before a valid preview, preserve inputs while temporarily disabled, keep unsaved/restored work guarded and block job/account switching while checkpoint/file or ordinary model requests are pending. Normal model requests use bounded client waits without claiming server cancellation after timeout. Reset assessments, confirmation and removal intent on restore; actual application still requires a fresh normal preview/review.
- Preserve the last known input context separately for rescue JSON after loaded options are invalidated. Allow structurally supported current-input downloads when editing is unavailable, without permitting stale/unknown-context saves or restore. Scope rendered server observations to API, job, editor, current credentials and account before display/download, preventing a prior observation from being treated as current during scope changes.
- Refresh connected evidence after an actual row-model save. Existing model/RDF generators, accepted review formats and old three-kind checkpoint hashes/envelopes remain unchanged. No existing retained user data is migrated or rewritten.
- Update typed/generated OpenAPI for all six kinds and raw modeling payloads, root README, changelog, implementation status and relevant checkpoint/model/child guides. No dependency, script, package-version, license, branding or maintainer-identity changes.

## Source verification

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed after shared modeling input/guard integration; later OpenAPI generation compiles the final core shapes and documentation. |
| `npm.cmd run build -w @sodpub/api` | Passed after source-context readers and validation were integrated. |
| `npm.cmd run api:openapi` | Passed for final core/API shapes, six-kind registry, current context descriptions and raw input schemas. No server was started. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after the three editors, notes and navigation guards were connected. Final production compilation covers the subsequent separately retained rescue context, scope-key guard and normal-model request guards. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core. No worker was started. |
| `npm.cmd run build -w @sodpub/frontend` | Passed for final source: 190 transformed modules, entry 546.24 kB, workbench 413.18 kB, service dashboard 40.80 kB and shared operation observation guards 8.42 kB. The existing warning for chunks over 500 kB remains. |
| Static schema/source/document inspection | All 96 generated local schema references resolve, and the six-kind checkpoint registry and three new payload variants are present. All 372 local links in eight current root/status/model/checkpoint/implementation documents resolve to existing targets. All five package versions remain 1.144.2. Inspected already-locked source readers, structural guard routing, reset of preview/confirmation/removal state, scoped checkpoint display, separate rescue/current context and unchanged older request-hash construction. No domain action or checkpoint write was invoked. |

No functional, browser, regression, filesystem, HTTP behavior, concurrency, account or recovery tests were added or run. No API/listener/worker/container was started, no model/RDF/dataset ZIP/release archive was generated and no retained account/job/checkpoint/journal was modified. Compilation/static checks do not establish real recovery, usable browser interaction or semantic correctness.

## Deferred verification

- Exercise the three real editor flows through incomplete input, explicit checkpoint save, reload/another browser, fresh context read, confirmed restoration, new model preview and separately confirmed application. Check empty selections, ordered composite identifiers, conditional expressions, child hierarchy/presence/literal rules, primary/child relationship modes and note visibility.
- Check personal/shared ownership, key rotation, account/API/job/editor switches and stale observations. Verify pending writes/file restoration block navigation, completed checkpoints preserve unsaved-input guards and no server record from a prior scope is downloadable as a current one.
- Exercise source CSV/CSVW, imported-class, parent/ancestor and model/history changes; absent/stale contexts; changed/deleted editing keys; incompatible columns; malformed/deep/oversized input; quota exhaustion and damaged storage. Old copies should remain inspectable where readable without becoming restorable through a new context.
- Exercise concurrent clients, exact/latest request reconciliation, changed intent, `If-Match` conflicts, interrupted staged writes, lost responses, audit failure and explicit tombstones. Confirm no silent overwrite, replay, cleanup or changed scientific output.
- Check temporary disabling, context invalidation, raw-input rescue with the original known revision, unknown-context JSON, exact-job/kind matching and fresh authorization. Confirm restored fields clear preview/confirmation/removal intent and cannot directly apply a model or relationship.
- Verify existing three-kind checkpoints/JSON files, existing model/rule/relationship templates, accepted review receipts and older scanner behavior with new filenames. Upgrade complete core/API/frontend together.

See [workflow, source binding and limits](../architecture/modeling-workbench-drafts.md). This increment supplies no independent reviewer identity, empirical outcome, approval, distributed editing or power-loss durability guarantee.
