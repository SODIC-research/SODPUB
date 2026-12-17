# Retained RDF composition — implementation record

Date: 2026-10-21. Source remains **1.144.2 / Unreleased**. The maintainer continues to prioritize technical work and defer functional tests and the empirical study.

A subsequent [queued composition increment](../research/queued-composed-rdf-implementation-2026-10-21.md) adds the seventh queue kind without changing these original snapshot/single-source contracts. The initial implementation/verification scope below remains historical.

## Implemented increment

- Extend the existing two-to-four-dataset composition with an explicitly confirmed local retention action, original actor/rationale and optional server-bound personal identity. Keep the composition method, per-job generator, nine checkpoint kinds, six post-processing kinds, software versions and existing domain receipts unchanged.
- Revalidate new snapshots through the same outer ordered selected/direct-target lock boundary as live previews. Hold these cooperating locks through file verification and commit; do not acquire a source-only lock before acquiring this set. Reconcile an existing exact revision separately under the anchor lock without requiring current source/target models or rewriting the producer.
- Write exclusive flushed N-Quads/observation/receipt files in a unique partial directory, validate all complete bytes and provenance bindings before directory rename, then verify the committed snapshot. Keep storage outside mutable work output. Retain visible incomplete attempts and individual damaged revisions; never automatically overwrite, repair, replay or evict evidence.
- Bind original preview revision, component/model/target evidence, selected rules, output and observation hashes/lengths, receipt hash, actor/rationale and creation time. Keep an enclosing historical receipt rather than changing the original read-only preview's semantics. Recompute the original preview content hash during retained reads.
- Add complete bounded history and three pinned historical downloads. Verify all snapshot files even for an individual receipt/observation request. Historical integrity remains explicitly separate from today's source validity and publication approval. Current models, imports, mutable output and targets are not required for these reads; the original anchor job directory is required.
- Add bilingual retention controls, original-producer feedback, explicit ambiguous-write guidance, complete history states and checked N-Quads/observation/receipt downloads. Check MIME type, exact bounded length, SHA-256, receipt pin, revision, historical-source marker and JSON bindings before saving. Account/job/evidence scopes hide stale results and cancel pending reads; shared navigation activity covers history and hashing as well as writes. Preserve raw choices on failure; no automatic retry.
- Attempt a separate audit event only after a new commit. Reuse does not reattribute a producer or assert a new source check/audit delivery. Distinguish `auditRecorded: false` from `null` on reuse. File commit, HTTP response and audit remain separate observations.
- Extend shared types/guards, endpoint catalog, generated OpenAPI, current README/changelog/status and architecture documentation. Add no package dependency, service, script, identity policy, release, source-data migration or portal action.

## Verification scope

Compilation and static integration checks completed successfully:

| Check | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed, including shared historical guards and retention/OpenAPI contracts. |
| `npm.cmd run build -w @sodpub/api` | Passed; repeated after final personal-identity enforcement. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core package. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed during integration; the final production build also compiles TypeScript. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 200 modules. Entry JavaScript 566.92 kB and workbench chunk 455.40 kB before gzip. The existing Vite warning about chunks above 500 kB remains. |
| `npm.cmd run api:openapi` | Passed; regenerated the API specification after adding retention schemas and endpoint contracts. |
| Static generated-spec inspection | All 120 local schema references resolve. Five new retention/history/file route contracts have strict write intent, typed JSON or N-Quads, required receipt pins and historical revision/hash/length/source-status headers. |
| Static translation inspection | Matching German/English keys: 28 new retention keys plus the existing 41 composition keys per language. |
| Static documentation/package inspection | All 424 local file links across nine current/touched documents resolve; all five package versions remain `1.144.2`. |

These checks establish compilation and static integration only. They do not establish actual successful retention, semantic correctness, browser usability, filesystem race behavior or recovery.

No functional, browser, RDF parsing/serialization behavior, regression, HTTP, filesystem, identity, concurrency, performance or recovery tests were added or run. No server, worker, listener, container or portal was started. No actual composition, source dataset, RDF snapshot, user account/checkpoint/journal, working package or archive was generated or modified during implementation. Generated build outputs and API documentation are the only executed generation paths.

## Deferred verification

- Retain actual two-to-four-source reviewed compositions with/without joint graph rules, inspect all three files, compare the original producer and verify lexical RDF values/provenance. Refuse collisions or failed rules without publishing a partial revision.
- Change source/target evidence and selection between preview and retention, while acquiring locks and before commit. Confirm exact revision conflicts and global lock ordering with normal model/RDF/archive/portal operations. Separate current source assessment from historical byte-integrity reads.
- Repeat the same revision with the same/different asserted or authenticated actor, changed rationale, unavailable targets/imports/output and lost HTTP responses. Preserve the original receipt and require exact requested selection/policy on reuse. Confirm that history works without mutable output while the anchor directory remains.
- Exercise malformed envelopes/previews, redirected roots/files, extra/missing files, checksum/length/revision mismatches, unreadable store entries, partial writes, retention capacity and oversized evidence. Never substitute an empty history, silently omit entries, regenerate historical files or overwrite a damaged committed revision.
- Interrupt before/after every file flush, precommit verification, directory rename, postcommit read, HTTP response and audit event. Inspect retained partials/commits without replay, adoption or cleanup. File/audit/directory durability limits remain explicit.
- Exercise personal/shared/local access, role/credential/account/job changes while reading/hash-checking/downloading, temporary disabling and pending navigation guards. Clear confirmation and reject stale results before save; keep draft inputs on unconfirmed writes and direct users to history without automatic retry.
- Check complete history/file stream bounds, content types and all revision/hash/receipt/source-status headers. Validate JSON bindings and scope after hashing. Confirm existing queues, working ZIPs, approval gates, single-source RDF exports and user data remain unchanged.

See [workflow, storage, API and limitations](../architecture/composed-rdf-retention.md).
