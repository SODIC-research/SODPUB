# Joint outgoing-target limits — implementation note

Date: 2026-10-16. Scope: local source after version 1.144.2, following grouped child-presence/row explanation work. **No functional/regression tests were added or executed, following the maintainer's request.** Compilation does not validate behavior.

Implemented source:

- Reuse the combined graph's exact outgoing target sets to count distinct target IRIs per source across all emitted object properties. Include hierarchy/additional child and separate local target links; deduplicate repeated source/target pairs. Retain full positive-count distribution, maximum and twenty deterministic examples in graph report version 4.
- Normalize explicit integer `maxOutgoingTargets` from 0 through 100000, including zero. Append the field without changing earlier policy object order when omitted. Reject unknown/malformed policy fields and noncanonical/repeated/invalid query forms. Policy method 4 combines the new maximum with existing incoming, cycle and connectivity assessments; omitted outgoing limits retain earlier methods 1/2/3.
- Derive complete violation counts from the full distribution, rather than bounded examples. A selected outgoing policy requires matching report evidence. Core generation independently refuses a failing policy; API previews remain inspectable, generation gates persistence and current downloads recheck retained policy/evidence under existing locks.
- Add bilingual export controls, exact-bound/observed/count findings, general outgoing statistics and saved-history policy display. Changing the bound clears preview/current-export controls/confirmation. Combine all selected constraints without installing a permanent dataset default.
- Use generator `sodpub-instance-rdf-32`; retain old receipts and policy compatibility for records without the new option. Update strict OpenAPI request/query contracts, synthetic CSV, README/status/changelog and architecture guides. Two existing generator-version assertions were aligned to 32, without adding or running scenarios.

Compilation performed:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Final core/API TypeScript builds passed; OpenAPI regenerated with outgoing-policy/query contracts. |
| `npm.cmd run build -w @sodpub/frontend` | Final TypeScript/Vite production build passed; 146 modules transformed, including the earlier expression/row explanation additions. |

Pending tests include default/zero/boundary/malformed policy/query inputs, pair deduplication across properties/jobs, same-IRI targets, self links, child/hierarchy links, optional empty references, isolated/literal-only sources, distribution/full violation counts beyond twenty examples and deterministic ordering. Combined policies, missing/damaged evidence, independent core refusal, preview/export/download revision binding, retained old receipt compatibility and concurrent source/target changes require execution.

Browser checks remain pending for bound changes/reset, failed/passing previews, disabled confirmation, combined settings, findings, current downloads and history reload. The [three-entity/five-triple example](../architecture/joint-outgoing-targets.md#example) describes intended results and was not executed. ZIP/checksum/container/portal workflows and empirical evaluation were not run. Source version remains 1.144.2; no release is claimed.
