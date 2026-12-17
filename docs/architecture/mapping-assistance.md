# Column profiles, property search and comparison

Later Unreleased work adds an [explained imported-property shortlist](imported-property-ranking.md): a separate name-based ordering followed by the same applicability checker for up to ten matches. Explicit search and catalog-order comparison below remain available. No automatic assignment or confidence claim is introduced; the curated ten-property mapper stays separate.

Implementation added on 2026-10-15. **Functional/regression tests are deferred at the maintainer's request.** Compilation is recorded separately in the [implementation note](../research/mapping-assistance-implementation-2026-10-15.md). The examples below describe intended behavior, not executed verification.

## Exact column observations

After loading imported properties and selecting a column, choose **Load column profile**. The read-only profile is tied to the current property-options revision, source CSV/CSVW and reviewed row model. It shows:

- Total, exactly empty and nonempty data rows.
- Distinct nonempty lexical strings and additional occurrences beyond their first appearance. `001`, `1` and ` 001 ` remain different values; empty cells do not participate in distinctness.
- Minimum/maximum Unicode code-point length of nonempty values. Whitespace, signs and leading zeros count; no normalization or rewriting occurs.
- Counts of full-cell ASCII digits, letters and alphanumeric values, outer ECMAScript whitespace and multi-digit ASCII numbers starting with zero. Character categories overlap; their counts should not be added together.
- Up to 20 most frequent exact spellings, ordered by frequency descending and then exact lexical value. Each includes its first data-row number. Display text is limited to 120 code points and visibly marked when shortened; identical displayed previews can still represent different full strings.

The core profile is bounded to 100,000 data rows and 8 Mi UTF-16 code units in the selected column. Limits fail explicitly rather than returning sampled statistics as complete counts. The API response is limited to 512 KiB. No nonempty values produces null length bounds and no draft character set or value list.

The loaded observation can be downloaded as JSON with observation time, revision and source/CSVW hashes. This downloads the already loaded snapshot; it neither refreshes the observation nor writes to job evidence or the ZIP. A snapshot is not a review decision, cryptographic attestation or continuing currentness guarantee.

## Explicit draft criteria

Once a property is selected, the profile can replace one criterion in the current rule draft while preserving all others:

| Action | Draft behavior |
| --- | --- |
| Use observed length bounds | Copy the observed nonempty minimum and maximum into the inclusive length criterion. Disabled for empty columns or lengths beyond the supported 1,000,000-code-point rule bound. |
| Draft an allowed list | Copy all full distinct nonempty strings, canonically sorted. Available only for 1–100 values, each at most 500 UTF-16 units. Never derive a closed list from truncated frequency previews. |
| Use observed ASCII character set | Prefer digits, then letters, then alphanumeric, but only if every nonempty value matches that complete-cell criterion. Disabled when no supported ASCII set covers all nonempty cells. |

These are observations about the loaded data, not proof that other future values are invalid. They do not automatically enable required values or uniqueness, choose a datatype, assign a property or save a review. Applying a criterion clears the current assessment/confirmation and requires a fresh check plus explicit reviewer decision. Contradictions with retained criteria are left visible in the normal applicability check. The [portable rule-template workflow](literal-lexical.md) can export the resulting draft.

## Search imported definitions

**Search properties** uses case-insensitive substring matching over IRI, labels, declared domains and ranges. The display can optionally show only properties whose retained ontology inspection supports their literal range. This is not a suitability score: a supported range may still have an unproven domain or incompatible values.

Filtering never changes the selected property or saved mapping. A selected property remains visible even when it falls outside the filter; the match counter counts actual filter matches. Filters are local to the editor and do not modify imports or the separately evaluated ten-property semantic mapper.

## Compare definitions under the same rules

Choose **Compare filtered properties** to inspect the first up to ten filter matches in catalog order. The table uses the same selected column, current row model, ontology context and canonical value-rule draft for all candidates. It shows applicability status, direct/unproven domain, row-type mismatch count, literal range, valid/invalid/unassessed/empty datatype counts and whether additional value rules fail.

Per-row domain mismatch counts are null/displayed as a dash when the underlying applicability policy does not calculate them. An unproven domain must not be interpreted as zero mismatches. The loaded comparison is also downloadable as a JSON snapshot with time, revision, hashes, common criteria and candidate summaries.

There is no semantic ranking, automatic selection or review token authorizing a decision. Select the intended property in the editor, inspect its individual applicability findings, then explicitly confirm the normal decision. Changing column, filter candidates, policy or context discards the displayed comparison. Requests are bounded to ten distinct imported properties, 100,000 data rows, 8 MiB source CSV and a 512 KiB response. Per-value examples are omitted from the comparison; the individual check provides detailed findings.

## Example workflow

1. Upload [mapping-assistance.csv](../../examples/datasets/mapping-assistance.csv), preserving the original zeros and whitespace during CSV review.
2. Import [mapping-assistance.ttl](../../examples/ontologies/mapping-assistance.ttl). Save a row model using `id`, class `https://example.org/sodpub/assistance#Record` and prefix `https://example.org/records/`.
3. Profile `code`. Expected observations: four nonempty rows, three distinct spellings, one repeated occurrence, lengths 3–5, one value with outer whitespace and three multi-digit digit-only occurrences with leading zeros. ` 003 ` remains unchanged.
4. Profile `status`. Expected observations: one empty cell, two distinct nonempty values (`open`, `closed`) and an ASCII-letter draft. An allowed-list draft contains both complete values but does not make the empty cell required.
5. Search for `Kennung` to locate the imported `ex:code` label. Search for `string` or use the literal-range display to inspect a different candidate set. Selected definitions remain visible even outside a new filter.
6. Compare candidates for `code`. `ex:label` has the wrong declared domain; `ex:related` requires entity modeling. A supported literal range alone does not establish semantic appropriateness. To use `ex:code`, select it and run its individual check before saving.

## API and evidence boundaries

Both routes require `data-steward` or `admin`, a completed CSV review and a current reviewed row model/import. They return `Cache-Control: no-store` and run under the existing job metadata lock. They write no files, approvals, reviews, mappings or RDF.

`POST /api/jobs/:jobId/row-subject-model/profile-column` accepts exactly `revision` and zero-based `columnIndex`. It returns schema `sodpub-row-column-profile-1`, current revision, source/CSVW hashes and a profile with method `sodpub-literal-column-profile-1`. A stale revision returns 409; invalid fields/columns or exceeded limits return 400.

`POST /api/jobs/:jobId/row-subject-model/compare-properties` accepts `revision`, zero-based `columnIndex`, 1–10 distinct current `propertyIRIs` and optional canonicalizable `valuePolicy`. It returns schema `sodpub-property-comparison-1`, source/CSVW hashes, canonical rules and bounded summaries in the supplied candidate order. Unknown fields or properties and exceeded limits return 400; changed context returns 409. The same applicability implementation as the individual check supplies assessments.

Both responses include an `observedAt` ISO timestamp from the API clock. These additions are read-only and use the existing one-process metadata locking model; they do not coordinate multiple API processes or externally edited files.

Results describe a loaded snapshot; current decisions always use the existing revision-bound individual check/review flow. This assistance does not itself change RDF semantics, the scoring catalog or existing receipts. Current generator `sodpub-instance-rdf-36` separately adds [named child models](nested-resources.md), also awaiting functional tests. Imported-object modeling, nested resources and target-graph traversal remain separate work.
