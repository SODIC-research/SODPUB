# Explicit local RDF composition — implementation record

Date: 2026-10-21. Local source remains **1.144.2 / Unreleased**. The maintainer prioritizes technical completion and continues to defer functional tests and the actual empirical study. This record describes source integration, not observed successful RDF generation or browser interaction.

Follow-up on the same date: a separate [retention increment](composed-rdf-retention-implementation-2026-10-21.md) adds explicit snapshots and historical receipts/downloads. The original read-only preview/direct-download contracts and the initial verification record below remain unchanged.

## Implemented increment

- Add a separate bounded composition method and shared browser/API contract. Explicitly select two to four completed local source jobs, preserving each source's statements in its own named graph. Keep existing single-source generator/review/export versions and six retained post-processing kinds unchanged.
- Reuse current instance-RDF preparation through an internal already-locked entry point. Each component independently revalidates reviewed row/class, applied literal, accepted child hierarchy, same-/cross-dataset relationship and source/target evidence. Composition copies selected component statements only, without automatic traversal, target fetching, inference or identifier rewriting.
- Discover selected direct-target histories, collect selected/direct dependency paths, acquire the existing globally ordered lock set and recheck histories/manifests/paths before preparation. Never nest ordinary single-source lock wrappers under an existing composition lock, and never admit an undiscovered unlocked target.
- Parse checked component N-Triples, verify original checksums/counts, preserve explicit named resources/literals and serialize N-Quads with deterministic source graph IRIs. Keep aggregate complete-input, statement, output, preview and dependency bounds. Oversized selections fail without silently removing graphs.
- Inspect ownership collisions and joint object-reference cycles/connectivity across selected graphs, including isolated owned resources and external endpoints and excluding `rdf:type`. Shared subject ownership blocks download. Explicit joint acyclicity/connectivity can also block it. Findings identify source graph and RDF statement ordinal, not fabricated CSV rows.
- Bind exact preview revision to selection, components, dependencies, policy, report, method and output hash/length. Recompute under locks on explicitly confirmed download, compare the revision and require passed identity/policy checks. Return checked N-Quads without storing server files, receipts, operations, audit events, ZIP state or approval.
- Add a German/English workbench picker, optional joint rules, source graph/revision table, full counts and bounded diagnostics/sample, loaded JSON observation download and checked N-Quads download. Bound streamed bytes and compare revision/hash/length before initiating a file download. Preserve raw choices on errors; source/scope changes invalidate observations and pending reads; selection edits and requests use existing leave/job/account guards.
- Allow known job UUIDs to be entered directly when the complete job list is unavailable/oversized, without bypassing server checks. Read at most 4 KiB of an error body to display a validated affected-job UUID; never render raw server messages. Existing bounded response readers retain their prior success-only behavior by default.
- Integrate with personal authentication's unconditional root-actor binding for POST requests. Verify and remove only the trusted server-bound transport actor before strict read-only payload validation; retain normal review/export identity rules and collect no inspection decision. Local/shared unknown actor fields are still rejected.
- Key rendered previews, loaded job titles and request feedback to explicit identity/input scopes, hiding stale data before effect cleanup as well as cancelling pending work. Include the affected job UUID on source path/manifest failures without exposing filesystem paths.
- Add typed/generated API documentation, endpoint catalog entries, current README/changelog/status and architecture guides. Existing nine draft kinds and server checkpoint formats remain unchanged; collection inspection controls are not another server draft kind. No dependency, script, package/version, license, branding, identity-policy or user-data migration.

## Verification scope

Compilation and static contract/document/source checks completed successfully:

| Check | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed, including the shared contract, composition method and API documentation schemas. |
| `npm.cmd run build -w @sodpub/api` | Passed; repeated after the final authentication and source-error handling changes. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core package. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed during integration; the final production build also includes TypeScript compilation. |
| `npm.cmd run build -w @sodpub/frontend` | Passed after the final scope-bound rendering changes; 196 modules. Entry JavaScript 560.28 kB, workbench chunk 443.77 kB before gzip. Vite still reports the existing 500 kB chunk-size warning. |
| `npm.cmd run api:openapi` | Passed; regenerated `docs/api/openapi.json` from the endpoint catalog and schemas. |
| Static generated-spec inspection | All 112 local schema references resolve. Both new POST paths expose strict selection bodies, the typed preview, and download confirmation/revision plus N-Quads/hash/length headers. |
| Static translation and documentation inspection | 41 matching keys per language; all 415 local file links across the seven touched documents resolve. |
| Static package metadata inspection | All five package versions remain `1.144.2`. |

These checks establish compilation and static integration only. They do not establish semantic correctness, usable interaction, concurrency behavior, performance or recovery.

No functional, RDF parsing/serialization behavior, browser, regression, HTTP behavior, filesystem, account, concurrency, performance or recovery tests were added or run. No API/listener/worker/container was started; no actual data/RDF/package/archive/composition was generated and no retained user job/account/checkpoint/journal or portal was modified. No release, commit or remote publication was created.

## Deferred verification

- Exercise two-to-four actual reviewed datasets through picker, preview, optional rules, explicit confirmation, observation JSON and checked N-Quads download. Parse complete output, check exact graph ownership and literal lexical values/datatype preservation, and compare original component counts/revisions/checksums.
- Cover primary/composite/conditional row subjects, nested models/ancestor presence, literal policies, same-/cross-dataset primary and child sources/targets, external endpoint references and unselected direct targets. Never copy an unselected graph or treat a class assertion as a connecting link.
- Exercise cross-graph cycles, isolated resources, connectivity through external object endpoints, identical/disagreeing resource ownership and duplicate selected IDs. Check complete counts, bounded examples and statement ordinals; diagnostics must never present fabricated source CSV row numbers.
- Change source CSV/CSVW, imported ontology/application/draft, primary/child/ancestor reviews, reference policies and target histories before discovery, during lock acquisition and between preview/download. Refuse stale or undiscovered targets; inspect global lock ordering with concurrent RDF/portal/archive/model work.
- Check input/statement/output/preview/dependency budgets, oversized complete job lists, unsupported RDF terms, corrupted component output and malformed response/count/policy bindings. Verify failure without partial output or silent selection truncation.
- Exercise byte/hash/revision/length failures, timeouts, permission changes and job/account/evidence switches while requesting, streaming, hashing or saving a file. Preserve raw choices, reset confirmation, avoid stale results and automatic retries, and verify navigation guards through global busy feedback.
- Confirm existing per-job RDF output/reviews/history, queue kinds, draft storage, package/approval gates and user data remain unchanged. Composition is local read-only inspection; no server retention, publication approval, independent evaluation or completed empirical result follows from this source increment.

See [workflow, graph semantics and limits](../architecture/composed-rdf.md).
