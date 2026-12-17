# Portable relationship drafts — implementation note

Date: 2026-10-16. Scope: local working tree after version 1.144.2, extending the [primary/child relationship workflow](primary-child-relations-implementation-2026-10-15.md). **No tests were added or executed, following the maintainer's request to continue programming and run tests later.** Compilation is recorded separately from behavioral verification.

Implemented source:

- Exported core schema `sodpub-nested-relation-template-1`, with strict `schemaVersion`, `definition`, `identifierColumns` and `referenceColumns` fields. Retain the complete canonical definition, including endpoint keys, same-row/ordered-column references and explicit reference policies. Omitted endpoint keys preserve the primary model convention; both-primary selections remain refused.
- Bind each primary identifier and explicit reference component by exact zero-based position/name, preserving reviewed order. Same-row drafts retain identifier bindings and an empty explicit-reference list. Refuse unknown envelope/binding fields, duplicate bindings, changed names/positions/order, invalid current identifier context and arity mismatches. Unrelated source columns need not match. No automatic name-based remapping is implemented.
- Limit templates to 1 MiB of text and UTF-8 bytes; check file size before reading and decode strict UTF-8. Accept an optional leading UTF-8 BOM. Portable drafts omit source cells/hashes, actors, assessments and decisions. Canonical creation also enforces the size bound.
- Add German/English JSON import/download controls to the relationship editor. Validate supplied model keys and the unambiguous object property against loaded current options. Preserve the key when editing a retained relationship; require explicit selection before importing an active key into an otherwise new draft. Invalid imports retain all previous draft/preview/reviewer inputs. Successful imports replace the draft and clear preview, actor/rationale and confirmation, requiring a fresh check/decision.
- Include file loading in dirty state and competing-edit/check/save/removal guards. Prevent overlapping file reads; generation/context/unmount guards discard late read results. Job/authorization/model revision keys remount the transfer controls. Download cleans up its temporary object URL. Import/download do not themselves make API requests, write reviews or mark ZIP state stale; later confirmed decisions retain the resulting definition through existing evidence paths.
- Add three importable envelopes matching the existing child-to-child, child-to-primary and primary-to-child raw API examples. Update README, status, changelog and architecture guidance. Existing raw definitions remain available for API/manual entry and are not accepted as template envelopes.

Compilation performed:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds passed; OpenAPI regenerated. No new API endpoints or request schemas are required for local draft transfer. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript/Vite production build passed; 139 modules transformed. |

Pending tests include schema/unknown-field/binding/duplicate/size/UTF-8/BOM checks, canonical roundtrips for each endpoint/reference mode, composite identifiers and lexical strings, reordered/renamed columns, changed identifier arity/order, ignored unrelated columns, unavailable models/properties and retained/new-active-key guards.

Browser execution remains pending for successful import reset, unchanged previous inputs after failures, download/reimport, concurrent loading/editing/preview/review controls, dirty/leave warnings, job/authorization/model changes during file reads, late completion/unmount handling and subsequent explicit review/export. The three envelopes and their described RDF outcomes were not executed. ZIP/checksum/container/portal workflows and empirical evaluation were not run.

Assessment methods 1/2, review/history/options schema 1, RDF generator `sodpub-instance-rdf-30` and existing immutable receipts remain unchanged. Source version remains 1.144.2; this addition is recorded under Unreleased and no release is claimed. See [workflow, format and examples](../architecture/nested-relations.md#portable-relationship-drafts).
