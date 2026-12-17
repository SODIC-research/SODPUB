# Reviewed column-to-vocabulary mapping

Implemented locally as an unreleased change after source version 1.143.0. This is a bounded, deterministic column-property mapper with human review. General ontology matching and independent evaluation remain open.

Separate [curated mapping templates](authoring-templates.md) now support deliberate input reuse across jobs. Exact unique labels suggest unchecked pairs; users can choose other pairs explicitly. Current target datatype/property eligibility and one-to-one selection govern adoption into an unconfirmed editor draft. Normal saving, renewed rationale/confirmation and approval invalidation remain required. No ontology/entity model, original approval or confirmed dataset lineage is transferred. New template behavior remains unverified.

## Workbench

1. Complete the CSV review. In Steward mode, use **Spalten mit Vokabularen verknüpfen / Link columns to vocabularies** below the publication metadata editor; in Expert mode, open the Metadata tab.
2. Inspect proposals and match reasons. Multiple candidates remain visible and nothing is selected automatically. An unknown column can stay unassigned or receive a manually selected, compatible catalog property.
3. Choose a property, reject the assignment or leave it pending. Read the property's context: a row describing an accident is not automatically a place or an address.
4. Enter reviewer and rationale, confirm the chosen meanings and any coordinate system, then apply. Only accepted assignments become `propertyUrl` values in `metadata/csvw-metadata.json`. Pending/rejected columns receive no explicit property assignment.
5. Review publication metadata again, rerun official validation and renew signoffs. Saving mappings refreshes the evidence ZIP. CSV values and dataset DCAT themes are not changed by assigning properties.

Search by column name or filter pending, pending ambiguous, accepted and rejected assignments. The decision count covers the complete table, and saving includes hidden columns. Each column now exposes non-empty, missing and distinct counts plus up to five example values from the improved CSV, capped at 200 characters each. These examples support human review; they are not a representative sample or new evidence of matching accuracy. Compatibility checks still use all retained values.

Failed requests retain unsaved choices. Changed source data, CSVW, metadata or review state produces HTTP 409. Reload explicitly discards the choices. A metadata editor refresh does not overwrite an open mapping draft. Unsaved choices support explicit revision-bound [tab-local recovery](editor-draft-recovery.md).

## Catalog and rules

### Explicit text datatypes

Each column now offers **Automatically inferred** or **Treat as text**. Text is useful for identifiers and postal codes, including numeric-looking values with leading zeros. Changing the choice resets that column's pending UI assignment and confirmation; review its meaning again before saving. Suggestions and eligible properties update immediately. The API recomputes compatibility independently and rejects incompatible assignments.

Saving writes the effective CSVW `datatype` and selected `propertyUrl`, records positional `datatypeOverrides` and `datatypePolicyVersion: sodpub-column-datatypes-1` in the review evidence, refreshes the ZIP and invalidates publication approvals. The suggestions artifact retains original `inferredDatatypes` and the explicit overrides. The original label/value matching method and property catalog are unchanged. CSV bytes are never converted by this operation; already lost zeros cannot be recovered. Choosing automatic restores the current inferred declaration, not a transformation of the values.

The POST request accepts an optional `datatypeOverrides` array with exactly one `null` (automatic) or `"string"` (text) entry per column. Omitting it preserves the current choices for older clients. Other explicit types are rejected. Legacy reviews without overrides use inference. Revision-bound local drafts retain type choices as well as assignments, and restoring a draft still requires renewed confirmation. Independent mapping evaluation must distinguish these human-selected types from automatic inference.

The browser-safe [catalog and rules](../../packages/core/src/semanticMapping.ts) use method `sodpub-semantic-mapping-2` and catalog `sodpub-column-properties-1`. The suggestion artifact includes the catalog snapshot. Catalog/rule changes require a version change and regression checks before release.

| Property | Implemented scope |
|---|---|
| `dcterms:identifier` | Identifier of the row resource, with text/integer values; does not declare uniqueness or a primary key. |
| `dcterms:title` | Textual title of the row resource. |
| `schema:name` | Textual name of the thing represented by the row. |
| `dcterms:description` | Textual description of the row resource. |
| `dcterms:date` | Calendar date related to the resource lifecycle. |
| `schema:startDate`, `schema:endDate` | Start/end dates of an applicable entity, such as an event. |
| `schema:postalCode` | Postal code of an address; requires string datatype to avoid numeric treatment of leading zeros. |
| `schema:latitude`, `schema:longitude` | Numeric coordinates within latitude/longitude ranges. The reviewer must confirm WGS 84 decimal degrees and the row's geographic subject. |

Property meanings follow the [DCMI definitions](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/) and Schema.org definitions for [name](https://schema.org/name), [start date](https://schema.org/startDate), [end date](https://schema.org/endDate), [postal code](https://schema.org/postalCode), [latitude](https://schema.org/latitude) and [longitude](https://schema.org/longitude). Alias lists and compatibility rules are SODPUB engineering choices, not rules prescribed by those vocabularies.

Labels are normalized for case, camel case, separators and diacritics. Exact alias matches precede whole-token matches. Substrings such as `key` in `monkey` or `lat` in `template` do not match. `Bezeichnung` offers both title and name. Unknown headers have no fallback; the former `schema:Text` class-as-predicate fallback is removed. Every assignment requires review. Match reasons are not calibrated probabilities.

Compatibility checks the current improved CSV, including all retained values for coordinates and calendar dates. Missing-value markers follow the profiler. Coordinates outside supported ranges are ineligible. Date properties require real ISO `YYYY-MM-DD` dates; regional formats and impossible dates cannot be assigned until corrected. Underlying datatype inference remains heuristic. Numeric-looking postal codes can now be explicitly declared as text before mapping to `schema:postalCode`; this does not verify their country-specific format or the row's domain meaning.

Columns are addressed by zero-based position, keeping duplicate labels independently reviewable. No dataset values are sent to a vocabulary service or language model.

## API and evidence

| Route | Behavior |
|---|---|
| `GET /api/jobs/:jobId/semantic-mappings` | Suggestions, eligible terms, current properties, decisions, history and revision for a completed job. Does not rewrite artifacts. |
| `POST /api/jobs/:jobId/semantic-mappings` | Requires the current revision, `confirmed: true`, actor/rationale and one decision per column. Requires data-steward/admin when authentication is enabled. Applies properties and refreshes the ZIP. |

Decisions contain `columnIndex`, `decision` (`pending`, `rejected`, `accepted`) and `termId`. Accepted IDs must belong to that column's eligible catalog subset; other decisions require `termId: null`. Arbitrary property URLs, RDF classes and URI templates are not accepted by this endpoint.

The stored evidence includes:

- `metadata/semantic-mapping-suggestions.json`: method version, proposals and catalog snapshot.
- `metadata/semantic-mapping-review.json`: current and previous decisions, actor, rationale, timestamp, source/CSVW hashes and method/catalog versions.
- `metadata/csvw-metadata.json`: confirmed properties as full IRIs in column `propertyUrl` fields, using the [W3C CSVW inherited-property mechanism](https://www.w3.org/TR/tabular-metadata/#inherited-properties).
- `metadata-stewardship/publication-metadata-draft.json`: a `semanticMappingRevision` hash binding publication metadata to the review record. Its change log records the change.

Saving resets metadata review before changing properties. Metadata edits, mappings, materialization and signoffs share the API's single-process job lock. Publication gates compare review, source and CSVW hashes and method/catalog versions. Missing or changed evidence blocks approval even when the DCAT assessment itself remains successful.

Package refresh updates checksums, verifies integrity and rebuilds the main evidence ZIP. If verification fails, the API reports the error; assignments already saved must be inspected/reloaded before retrying. Legacy suggestions are recomputed for display without automatic acceptance or mutation; saving explicitly writes the new artifact version. Earlier source archives and job exports remain historical until regenerated.

## Remaining boundaries

There is no arbitrary ontology import, class/relationship inference, value transformation, nested-subject construction, instance RDF generation, `valueUrl` inference or complete domain/range validation. Portal payload and public-release regeneration remain separate workflows; this feature updates the direct CSVW artifact and main evidence ZIP. Multiple API processes require external coordination.

Independent domain assessors, a frozen corpus and comparative study are still needed to measure precision, coverage and reviewer effort. The separate [mapping evaluation tools](../research/mapping-evaluation.md) prepare blank semantic-reference sheets, capture suggestions and score retained candidates against supplied independent judgments, with catalog gaps, ambiguity and abstention visible. A separate command scores saved review decisions after checking their source and CSVW bindings. These tools do not supply real judgments or observed participant effort. Synthetic regressions verify implementation behavior; they are not an independent ontology-alignment benchmark.

## Verification

```sh
npm run build
npm test
npm run test:metadata-publication
npm run test:review
```

API tests need the locked profile (`npm run profile:fetch`); browser tests need Playwright Chromium. Both use isolated fixtures. Executed checks are recorded in the [verification record](../research/semantic-mapping-verification.md).
