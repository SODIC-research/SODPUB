# Explained imported-property shortlists

Unreleased source implementation after finalized **1.145.0**. The imported literal-property editor can now create a deterministic name shortlist from the **current reviewed row model's ontology**, then apply its existing full-column checks to those candidates. This adds practical assistance for imported vocabularies without changing the separately evaluated ten-property mapper, assigning a property automatically or claiming general ontology alignment.

## Workbench flow

Complete CSV review, import the local ontology and confirm a current row subject model. In **Imported properties**, load current properties and select the positional column. Under **Suggest properties from the imported ontology**, load the explained shortlist. The current canonical value-rule draft applies to every candidate.

The panel shows the visible source-column label, catalog/match/assessment counts, observation time and up to ten candidates. Each includes the decisive retained label or local IRI name, language, name score and comparison method, plus the normal applicability status, domain observation, range, value counts and additional-rule outcome. Expanded details show word/trigram intersections and normal assessment reasons. Long matched terms have an explicitly shortened display; matching uses their complete bounded text.

**Select in property draft** explicitly selects that full property IRI, reveals/focuses the ordinary selector and clears any previous assessment/confirmation. It does not save a mapping. Run the individual check, inspect its findings, enter actor/rationale and confirm the normal decision. Existing revision-bound review, datatype handling, CSVW/RDF generation and renewed publication gates remain authoritative. Object/unsupported properties may appear as name matches but cannot become accepted literal mappings merely through this shortlist; use the appropriate modeling workflow.

The observation can be saved as JSON. This saves the already loaded read-only snapshot with source/CSVW/import/model/rule bindings; it does not update job evidence, the ZIP, approvals or mapping history. It contains no row samples, but can include the user's explicit allowed-value criteria as part of the common rule draft.

## Versioned name method

`sodpub-imported-property-ranking-1` compares the actual visible CSV source-header label, rather than an internally disambiguated duplicate-column key, to every retained literal `rdfs:label` and the property's local IRI name. All retained label languages participate; there is no translation service, synonym corpus, language-model call or remote ontology lookup.

Normalization is used only for comparison: split lower/digit-to-upper and acronym-to-word boundaries, apply NFKD, lowercase, fold `ß` to `ss`, remove combining marks, separate non-letter/non-number runs and collapse spaces. Original CSV cells, labels, identifiers and IRIs are not rewritten. An IRI tail is taken after its final fragment/path/colon separator and percent-decoded when possible for name comparison; the selected full IRI stays unchanged.

For each term compute:

| Comparison | Integer priority |
|---|---|
| Equal normalized names | 100 |
| Unique-word overlap | `floor(90 × intersection / union)` |
| Unique character-trigram overlap | `floor(140 × intersection / (headerSetSize + termSetSize))` |

Trigrams use compact normalized Unicode code points, only for names of at least four code points, and need at least two shared trigrams. A term takes its maximum applicable priority; ties prefer word overlap over trigrams. A property takes its best term; equal terms prefer labels over local names, then language and exact original text in lexical order. Return property matches scoring at least **30**, ordered by score descending and full IRI ascending.

These fixed priorities are **string-comparison heuristics**, not calibrated probabilities, semantic confidence, scientific quality indicators or judgments of domain meaning. No match does not establish that the ontology has no appropriate property. A score of 100 can still describe an inapplicable property. Names in a different language without matching labels can remain undiscovered; manual search/comparison stays available.

## Separate applicability stage

All at most 200 imported properties participate in the name search, but only the **first ten name matches** receive full-column applicability assessment. `matchedProperties` reports the complete lexical match count; `shortlistComplete` means only that this lexical set fits those ten places. Further matches remain unassessed, and the shortlist is not a complete ordering of every semantically suitable property.

For each candidate the API calls the same `checkOntologyProperty` implementation as the individual editor. This includes the current primary/additional/conditional row classes, optional named local RDFS mode, complete selected-column lexical datatype observations and the common normalized value policy. Applicability does not change name order. Missing/unproven domains remain unproven, and null row-type mismatch counts remain uncalculated rather than zero. No separate compatibility shortcut or acceptance rule is introduced.

The existing curated `sodpub-column-properties-1` catalog, `sodpub-semantic-mapping-2` suggestions and independent mapping evaluation protocol are unchanged. This new method needs its own future evaluation. Cross-import merging, unrestricted OWL reasoning, automatic assignments, global vocabulary search and independent mapping quality remain outside its scope.

## API, ownership and bounds

```text
POST /api/jobs/:jobId/row-subject-model/rank-properties
{ "revision": "<current property-options SHA-256>", "columnIndex": 0,
  "valuePolicy": { "required": true } }
```

`valuePolicy` is optional. Only these three request fields are accepted. The route requires data-steward/admin access, completed CSV review and a current reviewed row model/import; it takes the existing metadata lock and returns no-store. A changed property-options revision returns 409. Invalid input or exceeded bounds returns 400, never a successful smaller substitute. It writes no audit/domain files or assignment/review records and performs no network lookup.

The response `sodpub-property-ranking-observation-1` includes method, current context revision, source/CSVW hashes, ontology import/mode, exact positional column, complete row count, common criteria and candidate evidence/assessments. `observationRevision` binds method/context/column/rules and is deliberately distinct from an individual `assessmentRevision`; it cannot authorize a review.

- Source CSV and CSVW: **8 MiB each**, prechecked before model assistance loading and read through the bounded regular-file/path/handle reader. At most **100,000** data rows are assessed.
- At most **200** properties in the current model ontology and **10** candidate assessments. Existing ontology import size/statement/history bounds also apply.
- Header labels/internal names: **2,000 UTF-16 units**. Property IRIs/individual comparison terms: **8,192 units**; total comparison-term text: **4 Mi units**. Exceeded limits fail explicitly; terms are not silently shortened for scoring.
- Matched-term display: **160 units**, with a truncation flag. API/browser response: **512 KiB**; browser bounds bytes before UTF-8/JSON decoding and validates shared score/count/order/column/rule relationships.

The browser rejects redirects, uses a 120-second request deadline, supports explicit cancellation and cancels/hides obsolete job/account/model/column/rule contexts. Shared editor activity tracking keeps a completed read from releasing another pending action; the cancel control remains outside the disabled editing fieldset. Cancelling a browser read does not guarantee immediate cancellation of server-side analysis waiting/running under the job lock. Single-process ownership and ordinary source/review checks still apply.

For an illustrative workflow, use [mapping-assistance.csv](../../examples/datasets/mapping-assistance.csv) and [mapping-assistance.ttl](../../examples/ontologies/mapping-assistance.ttl), then compare the `code`/`status` headers with retained labels/local names. This example has not been executed for this increment. See the [implementation record](../research/imported-property-ranking-implementation-2026-10-24.md): build/type checks do not establish browser behavior, output equivalence, mapping quality or correct boundary/recovery handling. All tests remain deferred at the maintainer's request.
