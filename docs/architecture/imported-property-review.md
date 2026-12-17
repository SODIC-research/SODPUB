# Reviewed application of imported properties

The direct literal-mapping editor now supports account/installation-scoped [server checkpoints and exact-job JSON resumption](modeling-workbench-drafts.md#resuming-direct-mappings-and-cross-dataset-choices). Preserve incomplete selections/rules/notes under the exact property-options revision. Restoration clears assessments and confirmation; the normal property preview and separately confirmed CSVW application remain required. Functional/browser/recovery checks are deferred.

Implemented after source archive 1.144.2. This extends the [property applicability check](ontology-property-check.md) with explicit decisions and CSVW updates. The separate [instance RDF export](instance-rdf-export.md) now generates local RDF from these assignments. Object-property links are handled by the separate [relationship workflow](row-relations.md).

Multiple-class row models use applicability policy `sodpub-ontology-applicability-2`; single-class evidence keeps policy 1. All named domains must belong to the reviewed class set. The application snapshot and publication integrity check bind and recheck the complete row definition, including additional types.

## Workbench decisions

After saving a current row model, load properties and check a column/property pair. The result shows the existing CSVW property and datatype. Enter a reviewer, rationale and explicit confirmation, then choose:

- **Apply to CSVW:** requires `compatible-within-scope`. Replace the selected column's `propertyUrl` and set its datatype to the supported ontology range (`string`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time` or one of the [twelve restricted integer types](integer-literals.md)). Other columns and all CSV bytes remain unchanged. The confirmation includes the unchanged row subject definition.
- **Reject candidate:** retain the decision without changing CSVW or publication approvals. Rejecting a currently active imported assignment is refused; use removal instead.
- **Remove imported assignment:** explicitly delete that column's matching imported `propertyUrl`. Keep the datatype. This does not restore an older property or datatype. A different property currently present in CSVW cannot be removed through this action.

Reload properties to see the latest 20 history entries and total review count. Each entry shows its recorded action, actor/rationale, assessed range, CSVW datatype after the decision and value rules. Numeric endpoint exclusions and exact allowed strings remain visible after removal; earlier decisions are not replaced by the current assignment's rules. An entry without extra rules says so explicitly. For rejected candidates, the assessed range can differ from the unchanged CSVW datatype. Unsaved reviewer inputs participate in the leave/switch warning. Clear them explicitly to discard the review draft. The form has no browser draft recovery.

Optional [value rules](literal-value-rules.md) require nonempty cells, lexical uniqueness or [explicit numeric intervals](literal-numeric-ranges.md) or [allowed-value membership](literal-allowed-values.md) across the selected column. The check and decision must use the same canonical rules. Applying or changing rules requires a fresh check and confirmation. Active rules are restored on selection; removal requires those saved rules so its history records what was removed. These rules are retained in SODPUB evidence rather than written as CSVW constraints.

## Interaction with existing workflows

While any imported assignments are active, the curated ten-property mapper refuses writes and displays an explanation. Its existing save operation replaces assignments across all columns, so allowing it to write would silently remove imported decisions. Remove all imported assignments before using that mapper again.

Changing the row subject definition also requires removal of active imported assignments first. Reconfirming the same definition is permitted. If unrelated CSVW edits make the row model stale, reconfirm the same row definition before reviewing imported properties again. Damaged or missing ontology evidence must be restored before review; it is not silently ignored.

Apply/remove invalidate publication approval before changing CSVW. They preserve the confirmed subject definition by appending a row-model review bound to the new CSVW hash. Recheck publication metadata and obtain renewed role signoffs as required by the existing publication workflow. Refresh the evidence ZIP explicitly; these operations mark it stale rather than rebuilding it automatically. Rejection only adds evidence and marks the ZIP stale.

## API and evidence

`POST /api/jobs/:jobId/row-subject-model/review-property` accepts:

```json
{
  "columnIndex": 0,
  "propertyIRI": "https://example.org/sodpub/records#identifier",
  "assessmentRevision": "<exact hash returned by check-property>",
  "action": "accepted",
  "actor": "Reviewer",
  "rationale": "The column identifies the record represented by each row.",
  "confirmed": true
}
```

Actions are `accepted`, `rejected`, `removed`. Authorization requires data-steward/admin when enabled. The assessment revision binds the exact property, positional column and current model/data/import/history context. Save reruns the assessment under the metadata lock. A conflicting or repeated request against the previous revision returns HTTP 409; no automatic retry is performed.

- `metadata/imported-property-reviews.json` retains decisions, assessment, reviewer/rationale, source hash, before/after CSVW hashes and ontology import ID. Maximum 200 entries and 4 MiB; history is never silently truncated.
- `metadata/imported-property-application.json` binds the current CSVW/source hashes, row definition, policy version and active imported assignments. Its SHA-256 is recorded as the publication draft's semantic mapping revision with evidence kind `imported-properties-1`. Curated mapping uses evidence kind `curated` (legacy omitted kinds remain supported).
- Apply/remove also append a review to `metadata/row-subject-model.json`, subject to its existing 50-review/4-MiB bounds. Previous decisions remain retained.

Publication readiness verifies the application snapshot against current CSV/CSVW, row definition, active review entries and retained ontology sources; active properties must still pass the bounded applicability policy. This prevents stale or missing source evidence from being treated as current merely because DCAT validation passed. It does not establish full OWL conformance or independent reviewer authentication.

Files are atomically replaced individually, within one API process's job metadata lock. The multi-file update is not a filesystem transaction: approval is invalidated first, and interrupted writes can require repair or renewed review. After an error, reload the retained state before submitting another decision. Multiple API instances still require external coordination.

## Verification

Local API fixtures cover invalid acceptance, explicit confirmation, rejection without CSVW changes, concurrent reviews, exact CSV-byte preservation, string datatype application, current row-model binding, mapper protection, ontology damage detection and removal/history. The browser fixture covers application/removal and refreshed mapper state. Run `npm run test:metadata-publication` after building core/API, or the targeted `scripts/testImportedPropertyReviews.mjs` fixture.
