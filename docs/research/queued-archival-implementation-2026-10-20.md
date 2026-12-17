# Queued archival implementation, 2026-10-20

Source scope: connect versioned archive creation to retained post-processing, unified workflow observations and explicit existing-attempt recovery. Software remains **1.144.2 / Unreleased**. No API/listener, worker, Docker service, archive creation/reconciliation/download, account action or ownership recovery was started. No retained user dataset or operational journal was executed or modified. There was no release, commit or push.

Implemented:

- Add `archive-create` as the fifth serial post-processing kind. Bind the displayed archival candidate and all existing output/profile/implementation/identity inputs; require its candidate revision on submission and exact request reconciliation. Preserve previous input-hash shapes when the optional archival binding is absent.
- Reuse existing archival algorithms through internal already-locked observation/execution entry points. Preserve the direct wrapper's confirmation/identity checks, job lock, source/copy validation, final approval/source checks, receipt schema, retention bounds and rename commit. Persist actual copy/validation/ZIP/source/receipt/commit step observations without per-file journal writes.
- Use the operation UUID as archive UUID. Retain compact source/receipt/ZIP/file-count references, with separate domain archive-event and operation-completion audit observations. Keep archive files, journal and audit as separate commits; a late recording failure never starts another archive automatically.
- Queue new workbench archive submissions with current candidate confirmation and the common account-scoped exact request copy. Preserve notes across preview changes, retain explicit older direct-request reconciliation in a labelled compatibility section, refresh open history after connected operations and protect job/account switches while submitting or editing.
- Add archive phase/reference observations and archive navigation to the seven-stage workflow without a new mandatory portal gate. Pending archive work uses package activity and unknown dependent gates without waiting behind the job lock. Global operation history/counters/filtering also cover the fifth kind; successful archive results are not misrendered as failed validation.
- Add protected `reconcileOnly=true` to the existing archive endpoint. Verify an existing version or finalize only a complete checked pending receipt. Missing/incomplete attempts never enter the new-copy/assessment/ZIP path. The per-job operation history offers explicit confirmation using original immutable intent; personal mode requires its original account. Historical operation phase/result and separate interruption inspection remain unchanged. Record constrained reconciliation in the existing archive audit event.
- Update typed/generated OpenAPI, root README, changelog, architecture/status and archival/publication/monitoring guides. No dependency, npm script, package version, license, branding exclusion or maintainer metadata was changed.

Completed source verification:

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed; later OpenAPI builds also compile the final shared operation/workflow contracts. |
| `npm.cmd run api:openapi` | Passed; rebuilt core/API and generated fifth-kind candidate requests, compact result/workflow schemas and constrained reconciliation flag. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after initial queue/workflow integration; final production compilation covers subsequent reconciliation controls too. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated shared contracts. No worker process was started. |
| `npm.cmd run build -w @sodpub/frontend` | Passed after final preview guards/text; 186 transformed modules, entry chunk 540.85 kB, workbench chunk 397.67 kB, service dashboard chunk 40.52 kB and shared operation-response guard chunk 5.63 kB. The existing warning for chunks over 500 kB remains. |
| Static source/schema/document inspection | Inspected candidate binding, original-intent comparison, existing-attempt guard before new copy/ZIP creation and source-compatible old hashes. Generated local schema references and changed documentation targets resolve. This does not invoke endpoints or filesystem recovery. |

No functional tests were added or run, as requested. Compilation and static inspection do not establish actual archive correctness, interruption recovery, concurrency behavior, interoperability or browser usability. Earlier direct-endpoint/source verification predates the queued flow.

Deferred verification:

- Complete the actual reviewed-data/metadata/role/dictionary/package/archive browser path. Inspect acceptance versus completion, open-history refresh, notes/confirmation preservation, navigation, global history and account changes.
- Exercise missing/stale candidate input, changed source/policy/profile/implementation, retention failures, queued withdrawal, same-ID request conflicts and explicit lost-response reconciliation before/after completion.
- Interrupt before/after copying, ZIP construction, final source checks, receipt write, directory rename, domain audit, operation result and completion audit. Inspect retained ownership, journals and archive UUIDs without automatic replay.
- Reconcile already committed, complete pending, incomplete, missing, damaged and mismatched attempts. Confirm the constrained path cannot copy/build a replacement or reclassify the old operation. Exercise current key rotation, another account, role denial and lost reconciliation responses.
- Verify new-ID retries against current state, including the explicit possibility that a previous attempt already committed a separate version. Check schema/upgrade behavior and full receipt/ZIP downloads after later working edits.

This increment establishes no empirical result, external identity/signature, certified retention, remote publication, distributed transaction or automatic rollback. See [operating semantics and limits](../architecture/queued-archival-operations.md).
