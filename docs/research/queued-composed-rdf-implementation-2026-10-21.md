# Queued composition retention — implementation record

Date: 2026-10-21. Source remains **1.144.2 / Unreleased**. Technical implementation remains the maintainer's priority; functional testing and the actual empirical study remain deferred.

## Implemented increment

- Add seventh shared post-processing kind `composed-rdf-retain`, canonical explicit selection/policy options, a compact semantic/output/dependency binding and checked compact historical outcome. Keep the six older input-hash serializations unchanged by omitting the new field for older kinds. Keep existing generators, preview/receipt formats, snapshot files and nine checkpoint kinds unchanged.
- Route preview/preflight/execution through the outer globally ordered selected/direct-target composition lock boundary. Reobserve ordinary anchor inventory/draft/profile/code/identity binding inside those locks and compare exact accepted intent before effects. Reuse an internal already-locked retention commit with original producer/revision checks and durable queue progress, without nested lock acquisition or a second generation pass inside the lock.
- Retain acceptance IDs, normalized requests and exact semantic selection/revision on reconciliation. Require fresh current previews and new IDs for retries while preserving original explicit jobs and joint policy. Restart interrupts pending records without automatic replay. Preserve separate snapshot, journal, response and audit outcomes, including null domain audit status on reuse.
- Derive foreign pending participants from the entire store before history filters/pagination. Extend per-job polling/guards, global read-only monitoring and the existing seven-stage workflow with distinct composition navigation/outcome. Participation can be a selected source or a direct target; it does not reserve files or add a portal prerequisite.
- Change the workbench retention action to enqueue after a matching preview and account-scoped tab intent write. Protect the preflight-to-POST boundary with cancellation; retain unknown sent requests for explicit reconciliation. Bound preview/acceptance/error reads. Clear form inputs only after checked acceptance; show acceptance separately from retained completion.
- Add original producer/receipt outcome display and checked historical N-Quads/observation/receipt downloads from completed operations, retaining scope checks before browser saves. Keep independent history usable while other drafts/retry reasons are unfinished, under the existing foreground busy guard. Failed/interrupted operations point to history inspection before repeat work.
- Extend shared guards, typed/generated OpenAPI, endpoint catalog, German/English controls and current README/changelog/status/architecture documentation. No dependency, script, package version, identity policy, source-data migration, running service or remote publication was added.

## Verification scope

Compilation and static integration checks completed successfully:

| Check | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed, including the seventh kind, composition input/result guards, workflow type and documentation schemas. |
| `npm.cmd run build -w @sodpub/api` | Passed through final OpenAPI generation, including already-locked snapshot execution, journal bindings and participant derivation. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core package. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed during integration; final production build also compiles TypeScript. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 202 modules. Entry JavaScript 571.41 kB, workbench 453.16 kB, shared operation guards 18.23 kB before gzip. The existing Vite warning about chunks above 500 kB remains. |
| `npm.cmd run api:openapi` | Passed; regenerated the final API catalog/specification. |
| Static generated-spec inspection | All 124 local schema references resolve. Seven kinds, composition preview/result references, required selection/revision submission fields, bounded query JSON and participant dependencies are documented. Workflow retains seven stages and adds composition navigation/outcome. |
| Static translation inspection | Matching German/English keys: 14 new operation/navigation keys, 79 existing direct operation keys and 28 retention keys; labels exist for all seven kinds. |
| Static documentation/package inspection | All 421 local file links across eleven touched documents resolve; all five package versions remain `1.144.2`. |

These checks establish compilation and static integration only. They do not establish successful real composition generation/retention, correct queue interleavings, browser interaction or recovery. Legacy input-hash compatibility is based on the unchanged field serialization and omission of the new optional field; behavioral fixtures remain deferred.

No functional, RDF parsing/serialization behavior, browser, regression, HTTP, filesystem, identity, concurrency, performance or crash/recovery tests were added or run. No API/worker/listener/container/portal was started. No actual source dataset, RDF snapshot, package/archive, user account, checkpoint or retained journal was generated or changed. Build outputs and generated API documentation are the executed generation paths. No release, commit or remote publication was created.

## Deferred verification

- Run reviewed 2–4 source graphs through current preview, matching operation preview, tab intent persistence, 202 acceptance, progress, checked commit/reuse, global/workflow observations and all three historical downloads. Check original producer/time/rationale preservation and separate audit states.
- Exercise source/target/review/ontology/rule changes between all preview, acceptance and execution stages, including changed direct-target histories during lock acquisition. Inspect lock ordering with concurrent per-job/other composition operations and preserve old input revisions for all six legacy kinds.
- Check complete-store foreign dependency derivation through filters and cursor pages, overlapping selected/target participation, own/foreign pending combinations, idle refresh and target workbench transitions. Never substitute pending intent for a file reservation or current model approval.
- Lose preflight/acceptance responses, abort before/after sending, fail tab storage, switch credentials/account/job during reads/hash/download, and check unknown-request retention, exact-ID reconciliation and input preservation. No automatic resubmission, stale file save or producer reattribution.
- Interrupt every progress/snapshot/journal/audit boundary, including valid committed output with interrupted/failed operation. Inspect history without rewriting operation phase. Require new IDs/current previews and unchanged normalized selection/rules on retries; acknowledge possible effects and never adopt/delete partial attempts or overwrite damage.
- Check malformed/new/legacy journal bindings, wrong-kind options, extra fields, duplicate/unsorted IDs, missing anchor, bad output/receipt linkage, limits, capacities and refusal without partial replacement. Verify synchronous legacy retention remains source-independent on exact historical reuse, while new queued execution requires current source validation.
- Verify foreground draft/navigation guards, direct composition navigation from another tab, history reads with unfinished retry reasons, role access, historical source-status labels and absence of working-ZIP/archive/approval/portal changes.

See [workflow, locking, API and limitations](../architecture/queued-composed-rdf.md).
