# Recursive dataset dependency planning — implementation record

Date: **2026-10-21**. Implemented under **Unreleased**, retaining source/package versions **1.144.2**. This follows [portable composition packages](composed-rdf-bundles-implementation-2026-10-21.md), addressing the larger modeling-to-composition workflow: users can discover the local dataset scope implied by accepted cross-dataset relationships before explicitly selecting graphs.

## Implemented scope

- Shared browser-safe dependency observation types, canonical revision input and strict structural/derived-graph guards. Nodes identify completed/readable, unavailable, unfinished and damaged/unsupported histories; edges group all active accepted source/target selections with child-source/target counts. Guards recompute reachability, shortest seed distance, informative job-cycle membership, relation totals, closure/additional/unavailable lists and exact applicability flags.
- A read-only API endpoint, using the existing checked job context and authoritative target-review reader. Breadth-first discovery reads one job under its metadata lock, bounds the complete scope, releases discovery locks and rereads every observed job/history under globally ordered complete-scope locks. Changed state/history/edges conflict; unavailable targets remain explicit incomplete nodes. There is no automatic retry, partial proposal, RDF generation, ontology request, retained file write, audit, queue dispatch or portal call.
- Workbench planning from the anchor alone or the anchor plus filled manual selections, with bounded response reads, original seed/anchor comparison, canonical revision verification, explicit cancellation and account/selection/refresh scope protection. Users inspect job depths, states, relation counts and cycle limitations, save the observation as JSON and explicitly apply complete two-to-four-job proposals to the existing composition draft.
- Scope application preserves graph-policy choices and reviewer notes while clearing earlier preview/confirmation. The ordinary current RDF preview separately identifies direct validation targets outside the selected source graphs, making changed or deliberately partial scope visible. Planning does not enforce permanent closure or imply current semantic readiness.
- Bilingual explanations, typed/generated API schemas, changelog and authoritative README/status/architecture updates distinguish implemented planning from larger or enforced export closure and later portal policy.

No generator, composition revision, retained receipt, portable bundle, queue kind or draft kind changes are introduced. Existing per-job/selected-graph export semantics, seven operation kinds, nine checkpoint kinds, original retained artifacts and publication approvals are unchanged. The new API reads current local histories; the existing portable package inspector remains independent of source access.

## Verification performed

Only compilation and static integration checks were performed, following the maintainer's instruction to defer functional tests:

| Check | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with dependency contracts/guards, explicit content return type and documentation schemas. |
| `npm.cmd run build -w @sodpub/api` | Passed through final OpenAPI generation, including bounded discovery, lock ordering and complete-scope reobservation. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core exports. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed during integration; production build also compiles TypeScript. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 209 modules. Workbench 461.67 kB and entry 585.03 kB before gzip. Existing package worker remains 16.38 kB and local inspector 4.49 kB. The existing Vite warning for chunks above 500 kB remains. |
| `npm.cmd run api:openapi` | Passed; regenerated API catalog/specification without starting a listener or invoking dependency inspection. |
| Static generated specification | All 128 local schema references resolve. The new GET route has an optional bounded seed query and references the dependency observation schema; node/edge/observation schemas document 36 jobs, 1,296 pairs and explicit limitations. Existing package download contracts remain present. |
| Static translations | All 36 German/English dependency keys match; 39 direct translation occurrences and labels for all four node states resolve. |
| Static source/document/package inspection | Globally ordered reobservation, no direct file writes/network calls in the planner, steward/admin route protection, pending/scope guards and explicit application wiring are present. All 413 local links across eight touched documents resolve; five package versions remain 1.144.2, with seven operation and nine draft kinds. These checks are separate from graph/runtime behavior. |

These checks establish compilation and static wiring, not correct graph discovery on fixtures, cooperating lock interleavings, browser interaction or real API behavior. No dependency inspection, graph constructor/guard or RDF/package generation was executed on sample or real datasets. No functional, regression, browser, HTTP, filesystem, identity, concurrency, performance or crash/recovery tests were added or run. No API, listener, background worker, Docker service or portal was started. No real source, snapshot, archive, account, checkpoint or retained journal was generated or changed. Build outputs and generated API documentation were produced; no release/version bump, commit, push or remote publication was performed.

## Deferred verification

- Exercise anchor-only and multiple seeds; empty/partial/duplicate/repeated-anchor/invalid identifiers; unavailable or unfinished seeds/targets; empty, rejected, removed, damaged and unsupported histories. Incomplete nodes must never create a complete proposal or imply absent dependencies.
- Exercise chains, branching/shared targets, multiple shortest paths, cycles, self-targets, disconnected seed groups, targets that are already seeds and primary/child source/target combinations. Check exact grouped counts, overlapping child counts, breadth-first depths and distinction between job cycles and RDF resource cycles.
- Change manifest/history/target sets at discovery/read/lock boundaries. Check globally ordered multi-job locks with concurrent ordinary RDF/composition/model operations, complete-set reobservation and conflict without reading newly introduced external jobs under the old lock set. No automatic retry or deadlock should be introduced.
- Exercise exactly four/five and thirty-six/thirty-seven discovered jobs, complete response limits, query parsing and exact structural/canonical revision rejection. Confirm no truncated proposal, unintended row/property/rationale content, RDF generation or retained domain effect.
- Exercise cancellation, timeout, source/account/credentials/selection/refresh transitions and late responses; old results must not apply, display or save under a new scope. Verify disabled/pending navigation guards and explicit repeat inspection.
- Apply a complete proposal with manually chosen graph rules and unfinished reviewer notes; preserve those inputs, clear old preview/confirmation and require a fresh composition preview before download/retention. Change references afterwards and verify outside-selection diagnostics without falsely claiming enforced closure.
- Verify unchanged existing composition, queue retry/reconciliation, historical package/CLI and personal-role behavior. No current readiness or approval should be inferred from a readable historical relationship file.

Larger work remains: enforced/larger recursive export closure, collections of multiple retained revisions, full source/ontology/profile/environment preservation and explicit composition portal policy/transfer. The empirical study remains deferred separately. See [workflow, API, locking and limitations](../architecture/composed-rdf-dependencies.md).
