# Retained instance RDF operations — implementation record

Date: 2026-10-20. Local source remains **1.144.2 / Unreleased**. Scope is technical integration of reviewed semantic modeling with the retained workflow, not empirical evaluation or a verified release. Functional tests remain deferred at the maintainer's request.

## Implemented increment

- Add `instance-rdf-export` as the sixth retained post-processing kind. Share canonical RDF input validation between retained journal loading and browser response guards. Bind semantic revision, Turtle checksum, selected graph policy and sorted distinct target UUIDs alongside the existing complete output inventory/profile/code/identity observations. Older five-kind hashes omit the new field.
- Enter existing ordered source/target locking at the outermost operation boundary, never beneath a source-only lock. Reobserve full input under those locks and call internal already-locked preview/export entry points. Recheck all current model, literal, relationship, child and joint graph rules independently before effects. Changed target sets/snapshots and unavailable models do not become valid exports.
- Retain validation/write/commit/verification checkpoints and compact checked result references. New export evidence optionally links operation ID, rationale and verified account; verified reuse preserves the original evidence/producer. Keep existing generator revisions, semantic revision directories, output/evidence/retention bounds and the original two-key synchronous response.
- Record RDF completion and operation completion as separate audit observations with separate result flags. Keep domain, journal and audit commits separate. Startup never replays pending RDF work; explicit current-state retries use new IDs and must retain the original graph policy. Intentionally changed policies require a separate newly confirmed operation. Existing-revision reuse is verified rather than automatically rewritten.
- Derive foreign queued/running RDF dependencies for per-job pages from the complete store, independent of item filters/cursors. Keep own-job/global counters scoped as before. The target workbench polls and waits with conflicting edits; workflow fast paths return unknown dependent gates without blocking behind target locks. Recorded pending intent does not reserve target files before execution.
- Connect the German/English RDF editor to retained request reconciliation, role/account actor rules, queued controls, shared busy/dirty navigation and connected observation refresh. Preserve graph rules/rationale during temporary disabling, invalidate stale previews/confirmations and compare returned preview policy with the controls. Retry and saved-request views expose the retained policy, including an explicit no-extra-rules case.
- Display RDF outcomes in per-job history, unified workflow and the independent global dashboard. Preserve seven workflow stages and real portal prerequisites. Historical completion/reuse is separate from current source/target/file validity.
- Add server SHA-256/revision/length headers after existing current-download validation. The shared browser downloader validates expected retained checksum/bytes, streams within 16 MiB, checks exact length and computes SHA-256 before saving. Both operation-result and export-history downloads use it; history refresh invalidates prior loaded observations.
- Update typed/generated OpenAPI, root README, changelog, implementation status and related modeling/workflow/monitoring documentation. No dependencies, npm scripts, package versions, license, branding exclusions, maintainer identity or software release archives were changed.

## Source verification

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed; subsequent API/OpenAPI generation recompiles final shared contracts and documentation. |
| `npm.cmd run api:openapi` | Passed after final RDF retry-policy binding; rebuilt core/API and regenerated request, binding/result/dependency/workflow schemas and download-header contracts. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after initial queue, dependency, workflow and checked-download integration. Final production compilation covers subsequent policy comparison, retry display and bilingual wording too. |
| `npm.cmd run build -w @sodpub/worker` | Passed against updated shared contracts. No worker was started. |
| `npm.cmd run build -w @sodpub/frontend` | Passed for final source; 188 production modules, entry chunk 545.12 kB, workbench 404.90 kB, service dashboard 40.80 kB and shared operation-response guards 8.42 kB. The existing warning for chunks over 500 kB remains. |
| Static schema/source/document inspection | All 55 generated local schema references resolve; six kinds and RDF request/result/dependency/workflow/download contracts are present. All 361 local links in ten inspected current guides/root/status/implementation documents resolve to existing targets. All five package versions remain 1.144.2. Reviewed outer ordered-lock entry, same-ID reconciliation, retry-policy retention and conditional omission of RDF bindings for prior kinds. These checks do not execute domain actions. |

No functional tests were added or run. No API/listener/worker/container was started; no dataset, RDF instance file, evidence ZIP or release archive was generated and no retained job/account/journal was modified. Compilation and static inspection do not establish correct output bytes, browser behavior, lock scheduling, concurrency, live interoperability or recovery after interruption.

## Deferred verification

- Perform a real reviewed source-only and cross-dataset RDF path through preview, confirmation, accepted operation, completed result, export history and checked download. Include child-source/target mappings and every supported joint graph rule, failed findings and no-policy exports.
- Exercise source/target edits before execution and while cooperating locks are held, changed review sets, missing targets, multiple sources sharing a target and simultaneous source/target operations. Check full-store dependency scope across filters/pages, idle refresh, polling completion and unknown workflow gates.
- Exercise exact lost-response reconciliation before/after completion, request-ID conflicts, storage unavailability, personal account/role changes, source/revision/profile/code changes, explicit queued withdrawal and fresh retries with retained graph policy. Refuse silent policy weakening under `retryOf`.
- Interrupt before/after temporary write, rename, final readback, RDF audit, journal completion and operation audit. Inspect ownership/journals/temp files without automatic replay. Verify valid existing revision reuse preserves the original producer and rejects damaged/stale evidence.
- Verify actual server headers and bounded browser streaming/hash behavior for current, stale, damaged, wrong-length, wrong-revision, wrong-checksum, interrupted and oversized responses, including proxy/CORS handling and loaded-history invalidation. Confirm no download is saved after a cancelled context.
- Check retention boundaries and upgrade/downgrade behavior: 20 semantic versions, 2 MiB evidence, 16 MiB Turtle, 1,000 target IDs and unchanged queue bounds. Verify legacy synchronous consumers and older five-kind journals with the complete rebuilt distribution.

See [operating semantics and limitations](../architecture/queued-rdf-operations.md). This increment claims no empirical outcome, remote publication, automatic approval, signature, distributed lease or crash-atomic multi-file transaction.
