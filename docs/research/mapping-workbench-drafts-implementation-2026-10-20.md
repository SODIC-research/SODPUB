# Direct and relational mapping checkpoints — implementation record

Date: 2026-10-20. Source remains **1.144.2 / Unreleased**. This extends the [initial modeling checkpoint increment](modeling-workbench-drafts-implementation-2026-10-20.md). The maintainer continues to defer functional testing and the actual empirical study.

## Integrated behavior

- Add `literal-mapping`, `row-relation` and `target-relation`, completing nine checkpoint kinds across CSV review, metadata, curated mapping and the six semantic modeling forms. Existing envelope versions, intent hashing, owner derivation, tombstones, authentication and audit separation remain intact. No retained user record is migrated.
- Share bounded structural input guards across core/API/browser for raw literal/reference rules, empty choices, ordered source columns and notes. These guards preserve incomplete rules; domain validation, compatibility and confirmed application remain separate. No assessment, confirmation, decision or removal intent is included in the new payloads.
- Reuse exact property and same-dataset relationship option revisions through internal already-locked readers. Source observation, current column validation and checkpoint storage share the source lock without reacquiring it. Cross-dataset draft storage uses only the reviewed primary source row-state revision, refuses self-target IDs and never reads or locks the target. Target/child selections are explicitly unverified choices.
- Connect server save/restore and exact-job JSON resumption to the three connected editors. Mark restored/changed selections as unfinished work, retain actor/rationale before successful preview, reset assessment/confirmation/removal intent and prevent active-assignment policy effects from replacing restored rules. Preserve raw inputs and their known revision for rescue after context invalidation.
- Retain authored/restored rules when unfinished column/property choices are completed or tuples are adjusted. Saved mapping defaults apply only to unauthored rules; explicit restore-saved-rules actions remain separate. Incomplete column selections are not coerced to column zero for saved-assignment lookup. A first new target selection still initializes an empty tuple of the live target arity.
- Make cross-dataset context loading an explicit read separate from draft restoration. Preserve chosen target, child keys, tuple, property, rules and notes across failed/missing target loads and conflicts. Show unbound choices and absent selected IDs. Keep unfinished input when reloading available jobs or selecting another endpoint; invalidate paired evidence and require renewed checking. Current target identifier arity must match; a separately confirmed resize preserves leading components and adds blanks or drops excess components.
- Prevent silent source rebinding: compare a freshly observed source revision with the retained edited-input revision before loading a new paired context. A changed target alone does not stale the source-bound checkpoint; the live paired load/assessment is mandatory regardless. Actual review continues to use the existing ordered source/target locks, exact assessment revision and explicit confirmation.
- Extend global request/navigation protection to ordinary direct/relational requests, template reads, paired-row explanation and checkpoint/file actions. Keep active child controls mounted during their own busy state so shared activity does not invalidate their own file read or explanation. Use bounded 120-second client waits for the direct/relationship HTTP requests, without claiming server cancellation or automatic retry.
- Aggregate named checkpoint, HTTP, template and explanation activity in the common modeling helper. Announce transitions synchronously, ignore redundant inactive notifications and release the global busy indication only after the final held channel finishes. This also avoids clearing another channel through a template/component cleanup notification. Existing modeling editors keep the same checkpoint callback interface.
- Keep existing quotas, including 1,024 entries per job, and refuse a new checkpoint/tombstone before exceeding that entry limit. Existing entries can still be replaced at capacity within the unchanged byte limits. Nine kinds can exhaust the entry quota before every owner holds every kind.
- Update bilingual UI guidance, typed/generated API schemas, persistence endpoint descriptions, root README, changelog, status and architecture guides. No dependencies, scripts, generator/domain versions, license, branding, maintainer identity or package versions change.

## Verification scope

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with the nine-kind registry, shared input guards and typed schemas. |
| `npm.cmd run build -w @sodpub/api` | Passed for final source, including the already-locked readers, source-only target context and pre-insertion entry quota. |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | Passed after final core/API compilation; generated contract contains all nine kinds and the three new raw input schemas. No listener was started. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after checkpoint integration; final production compilation also covers the later aggregate activity and authored-rule retention changes. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core. No worker was started. |
| `npm.cmd run build -w @sodpub/frontend` | Passed for final source: 190 transformed modules, entry 548.23 kB, workbench 421.48 kB, service dashboard 40.80 kB and shared operation observation guards 8.42 kB. The existing warning for chunks over 500 kB remains. |
| Static schema/document/source inspection | All 105 generated local schema references resolve; all nine draft kinds have German/English labels. All 429 local links in ten touched root/status/mapping/checkpoint/implementation documents resolve to existing targets. All five package versions remain 1.144.2. Inspected guard routing, already-locked source readers, source-only target binding, input/policy preservation, aggregate activity channels and entry-quota insertion boundary. No domain guard, endpoint, checkpoint storage or recovery flow was executed as a behavior test. |

Compilation and static inspection do not establish real browser behavior, semantic correctness or recovery guarantees.

No functional, browser, regression, HTTP behavior, filesystem, quota behavior, concurrency, account, interruption or recovery tests were added or run. No API/listener/worker/container was started; no data/RDF/package/archive was generated, no portal was contacted and no retained job/account/checkpoint/journal was modified. No release, commit or remote publication was created.

## Deferred verification

- Exercise all three real forms through incomplete input, server save, another browser, exact-current restore, new preview and separately confirmed review. Cover composite column order, unfinished bounds, literal/reference policy preservation, notes and fresh confirmation/removal state.
- Exercise cross-dataset primary/child combinations, missing or changed targets/children, source drift, current target arity changes, out-of-catalog properties and repeated explicit context loads. Verify no active policy replaces restored rules, no stale source is rebound and all raw input remains rescuable after failed reads/conflicts.
- Check common busy/dirty/navigation handling for HTTP, rule/relationship file reads, checkpoint save/restore and paired-row explanation. Verify another account/job cannot take over an in-flight write and the initiating activity does not cancel its own read through shared busy state.
- Exercise owner scope, concurrent clients, exact latest request reconciliation, stale `If-Match`, changed request intent, lost response, audit failure and deletion tombstones. Check 1,024 entries, byte/owner limits, replacement at capacity, damaged storage and staged-write interruption.
- Check old three-/six-kind checkpoints and download files, source/context changes, stale rescue files, fresh authorization, accepted review/history/RDF behavior and upgrade compatibility. Older capacity scanners can reject the new kind filenames; upgrade core/API/frontend together.

See [workflow, source/target binding and limits](../architecture/modeling-workbench-drafts.md). No independent evaluation, distributed coediting, backup verification or crash-recovery guarantee is supplied by this source increment.
