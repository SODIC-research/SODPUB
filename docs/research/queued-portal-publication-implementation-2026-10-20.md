# Queued portal publication implementation, 2026-10-20

Source scope: extend retained post-processing through actual CKAN/piveau workbench publication, preserving exact accepted intent, explicit uncertainty and a common operational view. Software remains **1.144.2 / Unreleased**. No API/listener, worker, Docker service, portal transfer, queue control, ownership recovery or account operation was started. Existing retained user datasets/journals were not executed or changed. There was no release, commit or push.

Implemented:

- Four shared operation kinds: metadata validation, working-package refresh, CKAN publication and piveau publication. Portal previews bind the real target preflight alongside the bounded output/profile/implementation/identity observation; submissions must retain the displayed target revision. Existing two-kind input hashes keep their previous shape without the optional publication binding.
- Internal already-locked publisher entry points reuse existing remote behavior. Queued connector attempt IDs equal operation IDs and attempt directories are created exclusively. The old synchronous wrappers retain their original signatures/contracts. CKAN still checks remote dataset ownership and resource identity; piveau still sends the approved RDF to an existing catalogue without uploading CSV data.
- Separate retained local-effects and remote-mutation checkpoints. The remote checkpoint precedes the first mutating request; local preparation or read-only remote identity checks can fail earlier without claiming a remote mutation started. Completion, returned connector outcome, journal commit and audit delivery remain distinct.
- Unknown queued publication outcomes require actor/rationale inspection at the exact current operation revision before another queued transfer to the same job/target. Inspection preserves original phase/result and never contacts the portal or retries work. Known piveau rejection is distinct from uncertainty. New retries require a new ID, current preview, prior-attempt binding and explicit acknowledgement; restart interrupts pending work without replay.
- Bilingual portal forms now submit retained requests with actor/rationale and show acceptance separately from publication. Notes survive preview invalidation and participate in navigation guards. Exact request copies remain account-scoped and key-free for explicit lost-response reconciliation. Background history presents phases, connector outcomes, attempt bindings and inspection controls; open connector histories refresh after completion.
- The common workflow reports pending activity without waiting behind post-processing job locks, marks dependent gates unknown and shows per-target retained phase/outcome/preflight currency/inspection needs. The workbench preserves this activity view while disabling conflicting mutations. Local preflight comparisons never claim current remote equality. Service monitoring exposes uninspected remote outcomes separately from interrupted executions.
- Add an independent cross-dataset operation panel to the service dashboard. Complete-store server filters select all/pending/uninspected operations before bounded retained-ID cursor pages. Queue/inspection counts preserve their job/global scope independently of the filter; overlapping inspection needs count once in the filter. Exact dataset selection, explicit applied scope, current-context response binding, automatic/manual refresh, stale/denied/storage observations and old-page recovery keep read-only monitoring separate from controls.
- Shared browser guards check operation previews, bounded journal observations/pages and the returned accepted request intent. Invalid responses do not become successful empty histories or cause an unconfirmed request copy to be discarded. These are structural checks, not independent cryptographic journal verification or authorization.
- Connect global history to the current job workbench through the same selection handler as ordinary job-list buttons, preserving busy and unsaved-edit guards, normal telemetry and unavailable-job feedback. Navigation does not change domain state, acknowledge an outcome or create a new attempt.
- Update typed OpenAPI and generated JSON, root README, changelog, architecture/status and existing publication guides. The queue-specific barrier/reconciliation is explicitly separate from legacy direct publisher APIs. No dependency, npm script, package version, license or maintainer metadata was changed.

Completed source verification:

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with the shared operation/outcome/workflow contracts. |
| `npm.cmd run build -w @sodpub/api` | Passed after publisher/coordinator and workflow integration. |
| `npm.cmd run api:openapi` | Passed; rebuilt core/API and regenerated four-kind requests, conditional target revision, remote effects, inspection/result, workflow and complete-store filter/cursor schemas. |
| `npm.cmd run build -w @sodpub/worker` | Passed. No worker process was started. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after queued controls, workflow observations, history refresh and cross-dataset response guards. |
| `npm.cmd run build -w @sodpub/frontend` | Passed after guarded job navigation; 186 transformed modules, entry chunk 535.59 kB, service dashboard chunk 40.27 kB, shared operation-response guard chunk 5.12 kB. The existing warning for chunks over 500 kB remains. |
| Static generated-schema/source/link inspection | New kinds/bindings and local schema references inspected; package versions remain 1.144.2. This does not invoke endpoints or connector behavior. |

No functional tests were added or run, as requested. Builds establish compilation/bundling, not execution correctness. Earlier connector/browser fixtures describe their earlier synchronous contracts and do not verify the new queue flow.

Deferred verification:

- Run the actual browser path from accepted metadata/package work to both portals; inspect confirmation resets, unsaved-note guards, account changes, idle refresh and completion-triggered histories.
- Exercise global/job filters across more than 100 retained records, tied creation times, cursor records leaving the selected state, page refresh during concurrent submissions/inspections, malformed/foreign-scope cursors, stale/denied responses, visibility/manual refresh and account/scope changes. Confirm counters remain complete, guarded navigation preserves edits/busy state, unavailable jobs remain explicit and no global observation triggers a control action.
- Exercise exact request reconciliation before/after lost responses, conflicting request reuse, changed source/target/policy bindings, same-job serialization, queued withdrawal and explicit retry/inspection revision conflicts.
- Stop before/after local preparation, the persisted remote checkpoint, each remote action, domain completion and journal/audit commits; inspect ownership recovery and confirm startup never repeats a transfer. Check known rejection separately from uncertain transport/partial CKAN outcomes.
- Exercise malformed/oversized/checksum-mismatched stores, failed writes, bounds and upgrading existing metadata/package records. Inspect graceful/forced shutdown while connector requests are pending.
- Verify configured real CKAN schemas/plugins and a real piveau Hub Repo catalogue. Independently inspect remote acceptance, current metadata/resources, indexing and hosting prerequisites. Keep direct legacy endpoint behavior separate from queued guarantees.

No participant measurements, empirical effectiveness claims, complete eight-task broker trace, remote exactly-once transaction, live interoperability claim or automatic rollback follows from this increment. See [operating behavior and limits](../architecture/queued-portal-publication.md).
