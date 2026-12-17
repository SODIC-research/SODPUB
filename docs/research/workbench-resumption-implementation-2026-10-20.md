# Central workbench resumption — implementation record

Date: 2026-10-20. Source remains **1.144.2 / Unreleased**. The maintainer prioritizes technical implementation while functional tests and the actual empirical study remain deferred. This increment connects the earlier [nine-form modeling checkpoint work](mapping-workbench-drafts-implementation-2026-10-20.md) to one workbench entry point.

## Implemented increment

- Add shared core inventory types and a structural response guard. Require all nine known kinds in published order, exact known fields, consistent state/count metadata, source-unchecked limitations and an explicit personal/shared owner. A readable saved record is never classified as current or approved.
- Add a bounded, read-only metadata endpoint using the existing checksum/intent/owner-checked records, without reading source/ontology/model/target context or waiting behind their computation locks. Do not create files or audit entries. Isolate a damaged/unreadable kind as unavailable while retaining readable observations. Metadata omits unfinished values, notes, saving actors, credentials and paths.
- Add a saved-copy JSON endpoint requiring the exact selected version UUID. Refuse a changed saved copy instead of substituting another version; missing/deleted copies remain separate failures. Reuse the existing portable version-1 envelope, original context/time and download limit. Return exact byte length, saved version and SHA-256. No source validation, restoration, domain materialization or mutation occurs.
- Add the German/English central saved-work overview, counts/times, per-kind status, explicit refresh, direct editor navigation and JSON rescue. A first read follows selected job/account; connected evidence and local checkpoint observation/write events refresh it. Events carry only job URL/kind. There is no polling or cross-browser subscription; refresh explicitly for other clients.
- Bind browser responses and pending exports to job, credentials, owner and current roles. Cancel requests on scope changes and recheck scope before saving bytes. Bound metadata to 64 KiB; bound downloaded bytes to the selected response length and existing 8 MiB limit. Check exact length/SHA-256, fatal UTF-8/JSON, structural input and job/kind/context/time binding before creating a local download. No automatic export retry.
- Navigation opens a specific editor checkpoint section without loading/restoring data, clearing unsaved work, changing a domain decision or asserting stage availability. Non-review editors require completed initial processing to navigate; authorized saved JSON rescue stays independent of that stage. Existing seven publication stages and real publication gates remain unchanged.
- Preserve current checkpoint files, nine kinds, envelope/hash versions, owner policy, quotas, latest request reconciliation, deletion tombstones and source-bound restore. Add no version history, merge, cleanup, tenant policy, dependency, script, package/version, license, branding or maintainer change. No retained user data is rewritten.

## Verification scope

| Command/action | Result |
| --- | --- |
| `npm.cmd run build -w @sodpub/core` | Passed with the shared inventory types/guard and new endpoint schemas; final OpenAPI generation also compiles the metadata-tag description. |
| `npm.cmd run build -w @sodpub/api` | Passed after metadata inventory and version-bound saved-copy routes were integrated. Final OpenAPI generation compiles the weak metadata tag and preserves the earlier strong per-kind write token. |
| `npm.cmd run api:openapi` | Passed for final core/API source and both additive read-only routes, inventory response and portable saved-download schema. No API listener was started. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Passed after inventory/navigation/download integration; final production compilation also covers permission-failure refresh handling and the precise download-start message. |
| `npm.cmd run build -w @sodpub/worker` | Passed against the updated core. No worker was started. |
| `npm.cmd run build -w @sodpub/frontend` | Passed for final source: 193 transformed modules, entry 552.24 kB, workbench 429.97 kB, service dashboard 40.80 kB and shared operation observation guards 8.42 kB. The existing warning for chunks over 500 kB remains. |
| Static contract/document/source inspection | All 109 generated local schema references resolve. Both new GET paths select their exact response schemas, and saved download requires the version query. All 20 overview translation keys have German/English entries. All 392 local links in eight touched root/status/architecture/implementation documents resolve to existing targets. All five package versions remain 1.144.2. Inspected fixed-kind/owner routing, absence of source/target lock/context reads in the new paths, separate strong/weak tokens, bounded streaming, original payload binding, scoped pending-result handling and local notification flow. No domain function, endpoint, retained storage or browser/recovery behavior was executed as a test. |

Compilation and static inspection do not establish usable browser interaction, semantic correctness or recovery behavior.

No functional, browser, regression, HTTP behavior, filesystem, account, quota, concurrency, interruption or recovery tests were added or run. No API/listener/worker/container was started. No source dataset, RDF, package, archive, job/account/checkpoint/journal or portal was modified. No release, commit or remote publication was created.

## Deferred verification

- Exercise the central overview with empty/saved/deleted/unreadable kinds, every job stage and personal/shared authentication. Check counts and scope against each record, including corrupt envelopes and interrupted file replacement. A failed refresh must not show old counts as current.
- Navigate to each of nine editors in steward/expert modes with existing unsaved input. Check that fields remain intact, current options are still required, the exact checkpoint panel opens and no restore/domain action is invoked. Saved copies left after successful domain submission must stay visibly source-unchecked.
- Exercise independent metadata/rescue reads during initial processing, queued RDF/archive/portal work, missing/stale model/ontology context and unavailable targets. Check that no metadata/source/target lock or domain source reader is acquired and no directory/audit/output is created by a GET.
- Exercise replaced/deleted versions during download, lost/truncated/oversized bytes, malformed headers, wrong hashes and wrong job/kind/context/time. Require a newly observed/explicit selection after conflicts. Check fatal decoding and safe exact-byte browser saves through the configured reverse proxy/CORS layer.
- Check account/job/credential/role changes and unmounts during fetch, streaming, hashing and decoding. No result from an old scope should render or produce a downloaded file. Permission failures must not appear as an empty account store or fall back to shared scope.
- Check local checkpoint change notifications, uncertain write outcomes, explicit other-browser refresh and absence of feedback loops or automatic mutations. Verify previous per-kind comparison tokens, request behavior, storage formats and accepted domain decisions remain compatible.

See [workflow and limits](../architecture/workbench-resumption-overview.md). This source increment supplies no empirical finding, current-source/approval signal, version history or verified backup/recovery guarantee.
