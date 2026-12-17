# Publication metadata and official DCAT validation

Unreleased extension: the [multilingual publication workflow](multilingual-publication-metadata.md) adds an optional primary text language and manually authored title/description/keyword variants. The editor, API, recovery formats, both RDF graphs and portal projections share this policy. Existing official validation and current draft/RDF/signoff/package bindings still apply; new language-mode functional/browser/recovery tests are deferred.

Implemented locally on 2026-09-18, using the [locked GovData profile](official-dcat-validation.md). This does not certify GovData acceptance or every normative requirement.

## Workbench workflow

1. Finish the CSV review. Open **Publication metadata and official DCAT validation** in Steward mode or the Expert Metadata tab.
2. Complete the actual title, description, publisher, license and distribution address. Choose a license from the dropdown or enter another license URI. No data license is assigned automatically. Suggested URIs are choices, not evidence that a license applies to the uploaded data.
3. Where applicable, provide a contact name and email, website or `tel:` URI, and a period with at least a start or end date. Keywords are comma-separated. Select EU themes by name from the dropdown; several themes can be added and removed individually. No theme is selected automatically.
4. Record the editor and reason, confirm review of this metadata version, and save. Incomplete drafts can be saved. Malformed IRIs, invalid dates and reversed ranges are rejected before changing evidence.
5. Select **Validate saved metadata**. The API generates both DCAT graphs, reruns the core profile and runs the official profile. Actual severities, messages, properties, affected nodes and JSON evidence are displayed.
6. Resolve findings, save and validate again. Edits invalidate earlier approval. Unsaved edits disable validation and UI metadata readiness. Form changes survive switching modes/tabs, but not browser reloads or job switches.

The theme selector and RDF generator share the codes from the locked EU data-theme snapshot. The API accepts short codes and full official HTTP/HTTPS identifiers, normalizes them to codes on save, and emits each canonical HTTP concept IRI once. Existing drafts containing full URIs can be materialized without producing a doubled prefix. Unknown, foreign or already double-encoded theme identifiers are rejected before any evidence is changed; the editor keeps unknown saved values visible until the reviewer explicitly removes/replaces them.

A theme vocabulary finding now includes a plain-language explanation and a button to focus the selection. Existing validation results remain visible until another assessment runs. Correcting an input does not automatically approve it or rewrite historical assessments. Save with the recorded editor/reason and explicit review, then validate again; changed metadata still requires fresh signoffs.

The expandable **Local catalog draft** is an independent browser-only editor. Its form checks and exports do not update the selected job or confer publication approval.

The [column-to-vocabulary editor](semantic-mapping-review.md) assigns reviewed properties to CSVW columns. Saving assignments resets metadata review and binds the draft to the mapping evidence, so validation and signoffs must be renewed. Changed or missing mapping evidence also blocks approval, even if the separate DCAT assessment remains successful.

Metadata edits, materialization and column mapping changes also refresh the local CKAN draft projections. The [CKAN preview API](ckan-publication-connector.md) computes the current portal request and file hashes on demand. Live publication requires an explicit matching license configuration, the current preview revision and all existing publication approvals.

## Setup and API

Run `npm run profile:fetch` from the repository root to install/verify the locked assets. The API never downloads profiles during validation. `SODPUB_DCAT_PROFILE_CACHE` accepts an absolute path or a path relative to the repository root; default: `data/shacl-profiles/dcat-ap-de-3.0`. Missing or altered assets produce an error, with approval false. Core validation does not substitute for the official result.

| Route | Behavior |
|---|---|
| `GET /api/jobs/:jobId/publication-metadata` | Returns draft, byte-based `draftRevision`, current official result, completeness and recomputed approval |
| `POST /api/jobs/:jobId/publication-metadata/update` | Requires actor and rationale; saves fields and invalidates synchronization/approval. `reviewed` must be boolean; content changes reset review unless explicitly reconfirmed |
| `POST /api/jobs/:jobId/metadata-materialization/run` | Requires a complete reviewed draft; generates RDF, runs both profiles and returns findings or an official-validation error state |

Both POSTs require a completed job and data-steward/admin authorization when role enforcement is enabled. The UI supplies `draftRevision`; conflicting revisions return HTTP 409 without overwriting another edit. Legacy clients may omit it, losing optimistic concurrency protection. HTTP 200 does not imply conformance: inspect `approvalState.readyForHarvesting`.

Added optional fields: `contactEmail`, `contactUrl`, `contactTelephone`, `temporalStart`, `temporalEnd`. Existing `contactPoint` supplies the contact name; `temporalCoverage` labels a typed period, and `spatialCoverage` labels a typed location. RDF uses vCard contact IRIs, `dcterms:PeriodOfTime` with `xsd:date`, and `dcterms:Location`. Legacy license tokens and incomplete contacts/periods remain editable but can fail the official rules.

| Official state | Meaning | Metadata approval |
|---|---|---|
| `not-run` | No official assessment | False |
| `completed`, `conforms: false` | Engine found violations, warnings or informational results under strict conformance | False |
| `completed`, `conforms: true`, `current: true` | Draft and RDF match a successful assessment | True only with complete fields and recorded review |
| `stale` | Draft, generated RDF bytes or trusted profile lock changed | False |
| `error` | Execution failure, incomplete evidence or checksum mismatch | False |

## Evidence and publication boundaries

Each run creates `validation/official-dcat/<uuid>/` containing `draft.json`, RDF input, official assets/notices, lock, effective shapes, Turtle report and `assessment.json`. `validation/official-dcat-validation.json` identifies the latest result and its hashes. Earlier snapshots remain. Replay the RDF assessment with `npm run validate:dcat-ap-de -- --replay <assessment-directory>`; the API also checks the saved draft binding.

Reads and publication checks verify current draft/RDF hashes, assessment, report, shapes, captured draft/input/lock and all captured profile assets against the trusted repository lock. Checksums are not signatures. A new trusted profile lock makes old results stale. Historical packages are not migrated automatically.

Edits and materialization mark the evidence ZIP stale; refresh it before distributing changed evidence. HTML/PDF reports and the Expert Quality tab still identify the separate core-profile result; official findings are in the editor and assessment files. Quality scores remain pipeline snapshots.

Final signoff decisions, release freeze and live CKAN publication also require current metadata approval. Each approved role decision is bound to the SHA-256 hashes of the reviewed draft, both generated RDF files and the official profile lock. After a metadata edit and successful revalidation, each required role must renew its approval; old approvals do not become valid again. Revalidating an unchanged draft with byte-identical RDF and the same profile preserves its existing approvals. Generated RDF blank-node labels are stable per job and node role so identical materialization inputs retain identical bytes under the locked serializer.

Passing alone does not grant public-release readiness: signoffs, privacy/release decisions, dictionary review, package freshness and integrity remain separate requirements. The four CKAN draft projections are refreshed after metadata changes; other downstream public-release bundles and connector artifacts require their own preparation/review. The workbench's CKAN preview reads current fields, file hashes and publication gates on demand and after local saves; unsaved edits hide its earlier snapshot. Saving, validating or loading a preview does not trigger remote publication. See the [CKAN connector guide](ckan-publication-connector.md).

`GET /api/jobs/:jobId/approval/signoffs` retains the ledger fields and adds `draftRevision`, `metadataReady`, `officialValidationStatus` and live `validation`, including `staleRoles`. Supply that `draftRevision` when posting a signoff to reject concurrent metadata changes with HTTP 409. Legacy clients may omit it, but then the decision applies to the server's current revision at submission time. Pre-validation approvals can still be recorded but cannot authorize publication, even after validation; record a new approval afterwards. Legacy approvals without a binding similarly require explicit renewal. Rejections and requests for changes remain blocking.

Signoff fields must be non-empty strings. When role enforcement is enabled, a caller may record only a role included in its role header; admin can record on behalf of another required role. This uses the existing shared-token/header scheme and does not establish independently authenticated reviewer identities. Replaced non-pending decisions remain in the ledger's `history`; reads do not rewrite old records or fabricate bindings. This local history is not tamper-proof. See [signoff verification](../research/signoff-binding-verification.md).

Metadata mutations, signoffs, release freeze and CKAN publication are serialized within one API process. Multiple processes sharing a directory need external coordination; this is not a distributed transaction or filesystem tamper protection. Other legacy package operations are outside this lock.

See [initial verification](../research/metadata-publication-verification.md) and the [theme selection/URI regression checks](../research/metadata-theme-verification.md).
