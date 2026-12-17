# Local post-processing implementation, 2026-10-19

Source scope: retained API operations for metadata materialization/official validation and working-package rebuilding after the initial CSV workflow. Software remains **1.144.2 / Unreleased**. No API was started, no operation was submitted/executed, no existing dataset was processed and no portal or broker was contacted during implementation. No software release, commit or push was performed.

Implemented:

- Shared operation/preview/history contracts and a separate serial one-API coordinator. Persist accepted intent before scheduling and retain mutable checksum-checked journals outside dataset output. Bound storage to 2,000 global records/100 per job/128 KiB per envelope/32 history entries; do not automatically delete history or ambiguous temporary files.
- Reuse actual metadata materialization/official validation and package rebuilding under the cooperating job lock. Split metadata's internal already-locked entry point without changing the legacy wrapper. Hash current output files, bind profile lock, implementation/Node fingerprint, draft, inventory counts and identity policy, and retain the input observation. Recheck before effects.
- Exact request-ID reconciliation without duplicate execution, explicit queued withdrawal, conservative failure effects and retained personal/control identity. Startup marks pending/running work interrupted without replay. A new retry needs a new ID/current preview and explicit acknowledgement of possible prior effects. Interruption inspection preserves the interrupted phase and never declares success.
- Seven API operations covering global/per-job history, preview, detail, submission, cancellation and inspection; current state revisions distinguish controls from original input revisions. Completion remains separate from assessment conformance/approval. Domain writes, journal state and audit observations remain separate commits.
- Workbench metadata-validation and package-rebuild actions now submit queued operations. Add German/English history, actual steps, account/rationale, input hashes/counts, outcome inspection and explicit controls. Poll pending work, refresh connected observations for fast or observed completions, block conflicting edits, retain account-scoped unconfirmed request copies and never automatically repeat a mutation.
- Service observations for operation readiness/storage/interruption, updated OpenAPI and root README/changelog/status/architecture documentation. Existing synchronous APIs, local/shared/personal access and separate Zeebe machine authentication remain available. No new dependency, npm script, package-version bump or deployment action.

Completed verification:

| Command | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with shared local-operation contracts. |
| `npm.cmd run build -w @sodpub/api` | Passed with coordinator, locked action adapter and all controls. |
| `npm.cmd run api:openapi` | Passed after final input-binding changes; rebuilt core/API and generated operation schemas, seven operations and 200/202 reconciliation/acceptance responses. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core contracts. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed with queued actions, operation history and account-scoped reconciliation. |
| `npm.cmd run build -w @sodpub/frontend` | Passed; 178 modules, entry chunk approximately 524 kB. The existing Vite warning for chunks above 500 kB remains. |

Verification consists of source/schema inspection, compilation, production builds and documentation generation. All five workspace package versions remain 1.144.2. Functional, browser, concurrency, account, API-behavior, filesystem, power-loss/recovery, Docker, database and broker tests were neither added nor run, as requested. These results do not establish actual execution, crash recovery, authorization correctness or empirical effectiveness.

Remaining scope: one owner/API process, separate initial and post-processing queues, two supported local operation kinds, hash observations rather than retained input copies, cooperating locks rather than a domain transaction, no automatic replay/rollback, no cancellation once execution starts, no automatic retention cleanup and no distributed execution. Idle workbench history requires refresh to discover another client's new operation. Broader semantic/RDF/portal/archive coordination remains separate. See [operation, identity and recovery semantics](../architecture/local-post-processing.md).
