# Publication workflow implementation, 2026-10-18

Scope: one current local workflow observation from CSV processing through metadata/role prerequisites to portal-specific preflights; actual workbench role decisions and package rebuilding; explicit CKAN frontend publication; common busy/dirty/navigation integration. Source remains **1.144.2 / Unreleased**. No release, archive, commit, remote publication or real job mutation was performed during implementation.

Implemented:

- Shared seven-stage contract and `GET /api/jobs/:jobId/workflow`, lifecycle-only reads for incomplete jobs, one local metadata lock for completed observations, reuse of current metadata/signoff evidence and real read-only CKAN/piveau preflights, target-independent readiness and per-section unknown evidence.
- German/English workbench navigation, observed time, explicit refresh, initial-processing polling, current-state response validation, honest privacy/package/portal semantics, and removal of generated-readiness booleans from primary approval indicators.
- Required-role decisions with rationale/confirmation and role-aware permissions; exact `reviewRevision` binds ledger bytes, draft and current validated metadata. Optional token preserves old API callers; the new workbench always supplies it. Concurrent changes return 409 before mutation.
- Manual package refresh serialized with cooperating metadata mutations. Directory assessment precedes archive replacement, assessment action enters the final checksums/ZIP, caught finalization failures mark the package stale. Data-dictionary writes also use the lock and mark stale before writing.
- Explicit CKAN frontend publication using the displayed preview revision, name/confirmation, exact expected-resource response checks, attempt receipt and conservative unconfirmed outcomes. Both portal UIs refresh the central observation and share the workbench busy state. No automatic retries.
- API contracts/OpenAPI, README status, architecture guide and changelog updated.

Completed verification:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Passed; builds core/API and regenerates `docs/api/openapi.json`. The workflow response schema and signoff `reviewRevision` are present. |
| `npm.cmd run build -w @sodpub/api` | Passed, including dictionary locking and the revised package-refresh path. |
| `npm.cmd run build -w @sodpub/worker` | Passed. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed. |
| `npm.cmd run build -w @sodpub/frontend` | Passed after the final workflow/portal integration; 166 modules. Vite reports an entry chunk of about 501 kB and its standard 500 kB size warning. |

Verification is limited to compilation, production builds, OpenAPI generation and source/schema inspection. Functional, browser, broker, database, Docker, concurrency, crash/recovery and live-portal tests were neither added nor run, as requested. No participant or empirical study results were produced. No runtime/recovery claim follows from these compiler results.

Limits: one API owner; only cooperating writers share the local lock; no independent reviewer identities; names/rationales are asserted inputs; privacy role is risk-policy dependent; package assessment is retained rather than a fresh ZIP rehash; package refresh is not a crash-atomic multi-file transaction; no remote portal status query or publication proof from local readiness. Existing freeze descriptors are not converted into an immutable version store by this change. See [operation and semantics](../architecture/publication-workflow.md).
