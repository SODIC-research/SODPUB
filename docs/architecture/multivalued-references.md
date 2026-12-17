# Explicit multivalued entity references

Unreleased after finalized **1.145.0**. Source implementation is connected across inspection, individual review, retained history, drafts/templates, child projections, local RDF generation and the bilingual workbench. **Functional, browser, RDF-equivalence and recovery tests are deferred.** Compilation is not evidence that these workflows have been exercised. See the [implementation record](../research/multivalued-reference-implementation-2026-10-24.md).

## Encoding and scope

Omitted `referencePolicy.referenceValues` keeps the existing **one exact lexical tuple per source row** behavior and method versions. The UI initially selects this mode. Punctuation, semicolons, commas, brackets and full IRIs never enable splitting automatically. An identifier that itself contains JSON-looking text remains an ordinary identifier in this default mode.

Explicit `referenceValues: "json-arrays-1"` selects a different, versioned cell representation. Each selected reference-component cell contains a JSON array of **strings**. A single-key cell containing `["001","002"]` denotes two target keys, preserving the leading zeros. Numbers, null, booleans, nested arrays and objects are refused; values are never coerced, trimmed, case-folded or resolved as IRIs. JSON escapes are decoded by the JSON parser before exact key comparison. Source CSV and CSVW are not rewritten.

For two to four ordered identifier components, select one reference column per component as before. Arrays must have equal lengths. Entries at the **same position** form one complete target key:

| First component cell | Second component cell | Target tuples |
|---|---|---|
| `["001","002"]` | `["01","03"]` | `001/01`, then `002/03` |

There is no Cartesian product, delimiter guessing, inferred target entity, automatic mapping or additional value ontology. A full decoded identifier must already exist in the reviewed target model. Domain/range and actual conditional row types are checked for each resolved link under the selected retained ontology policy.

All selected raw cells exactly empty, or all selected arrays `[]`, means **no references**. Mixed raw blanks and arrays, unequal array lengths, empty decoded components, invalid JSON, wrong item types and repeated complete tuples within a row invalidate that entire row. No partial tuples from an invalid list are counted as resolved or emitted. Duplicates require an explicit source correction; they are not silently deduplicated into an RDF set. `"001"` and `"1"` remain different keys.

## Integrated entity paths

The shared decoder is used by [same-dataset primary relationships](row-relations.md), [separate primary targets](target-row-relations.md), [cross-dataset child targets](cross-dataset-child-targets.md), [cross-dataset child sources](cross-dataset-child-sources.md) and [same-dataset primary/child relationships](nested-relations.md). All primary/child endpoint combinations previously supported by those workflows can use explicit reference columns in list mode. Original source/target row numbers and the one-based list item are retained in findings where relevant.

Nested `same-row` mode is already a positional relationship, with no user reference cells to decode. Combining it with list encoding is refused. Switching the editor to same-row clears the list setting. Nested column mode exposes the same encoding control as the primary and separate-target editors.

Only actually emitted child sources participate. Nonempty selected raw cells beneath an absent source child still block acceptance/export, **including literal `[]`**. Leave those raw reference cells empty; the feature does not weaken child-presence safeguards. Target-child findings distinguish a missing identifier from an existing primary row whose selected child is absent. Own/ancestor bindings, ordered locks and current source/target review evidence remain required.

## Counts and explicit constraints

List-mode assessments add `referenceLists` with `encoding`, `rowsWithReferences`, `emptyRows`, `invalidRows` and `references`. These row categories describe the emitted source scope and sum to that scope's row count. `references` counts entries only from entirely valid decoded rows, including entries whose targets are unresolved. The ordinary `counts.resolved`, `counts.unresolved`, `counts.selfReferences` and conditional type-mismatch counts refer to **individual references**; `counts.empty` counts source rows. Invalid-list rows are separate and block acceptance even when no unresolved target tuple could be produced. Reference counts therefore must not be presented as a partition of source rows. The workbench displays these units explicitly.

- `required`: each emitted source row needs at least one complete reference. Empty cells and empty arrays fail; invalid lists and unresolved targets already block acceptance independently.
- `forbidSelfReferences`: every individual source/target pair must differ.
- `uniqueTargets`: a target may occur in at most one source row for this exact selection. Within-row duplicates are invalid regardless of this optional rule.
- `targetCardinality`: count **distinct source rows** per emitted target, including zero-use targets. A duplicate item cannot inflate this count because its entire row is invalid.
- `requireAllTargets`: every emitted target must be referenced by this selection. Other selections do not satisfy this obligation.
- `acyclic`: available for the existing same-model scopes. The list path uses the shared iterative strongly connected component analysis, supporting multiple outgoing links. `cycles` counts cyclic strongly connected groups and `cyclicReferences` counts edges inside them; it does not enumerate every simple cycle. Default single-reference traversal remains unchanged. Combined RDF graph policies still combine every relationship and hierarchy link.

Checking is read-only. Changing the encoding clears the ordinary preview/confirmation. Exact normalized encoding/rules are bound to assessment revisions and retained decisions. Acceptance still requires explicit actor/rationale/confirmation and replaces only the same existing selection identity. Draft/checkpoint and template restoration preserve encoding but require fresh assessment and confirmation. Older decoders refuse the unknown policy field; there is no migration of existing decisions or reinterpretation of old cells.

## Individual explanations and RDF

The existing source-row explanation for a relationship with a checked child endpoint accepts optional one-based `referenceIndex` in list mode, default 1. Choose an existing zipped item; empty/invalid rows require item 1. Schema `sodpub-target-relation-row-explanation-3` adds `referenceList` and decoded component excerpts, retaining exact whole-assessment binding, original row, target use, actual types and source/target presence evidence. The complete mapping may still fail because of another item or row. Primary-only relationships retain their ordinary full assessment and findings; this does not add a new primary-only row-explanation endpoint. The browser uses bounded fatal-UTF-8 reads, a deadline and context checks. Existing single-value explanation schemas 1/2 remain available.

Generator `sodpub-instance-rdf-37` consumes the same decoding rules independently of preview state. Malformed rows, missing targets and forbidden constraints fail generation rather than dropping links. It emits one object link per resolved item, retains the list policy/counts in relationship evidence and carries item positions into joint cycle findings. The earlier conservative 100,000-potential-statement reservation is augmented by actual extra list links; the final graph/reference bounds and 16 MiB serialized RDF bound also apply. Nested relationships have an aggregate 100,000-edge bound. No output is truncated to fit. Existing retained RDF versions are not rewritten; new previews use the new generator revision. Target graphs are not automatically copied or published to CKAN/piveau.

New list methods are `sodpub-row-relation-check-13`, `sodpub-target-row-relation-check-11`, `sodpub-target-child-relation-check-2`, `sodpub-source-child-relation-check-2` and `sodpub-nested-relations-3`. Child wrappers retain the underlying applicability method. Existing single-value assessment methods and reports are preserved in source; runtime byte/behavior equivalence remains untested.

## Bounds and CSV representation

| Bound | Maximum |
|---|---|
| Items in one source row | 64 |
| Raw selected component cell | 65,536 UTF-16 code units |
| Decoded string component | 4,096 UTF-16 code units |
| Valid decoded references in one selection | 100,000 |
| Raw selected component cells in one selection | 64 Mi UTF-16 code units |
| Explanation response | 64 KiB; raw/decoded component excerpts at most 200 UTF-16 units |

Cell/row errors produce bounded findings and invalidate the complete row. Whole-selection budgets fail the observation/generation, never return an apparently complete prefix. Existing CSV/model/history/template/request/ontology/RDF limits remain additional constraints. These are in-memory local bounds, not streaming arbitrary-size datasets, distributed execution or general per-installation quotas.

JSON quotation marks also need normal **CSV escaping** in a CSV file. This unexecuted documentation example uses the existing `records.ttl` Record/relatedRecord vocabulary and a single `id` key:

```csv
id,relatedIds
001,"[""002"",""003""]"
002,[]
003,[]
```

Select `relatedIds`, choose JSON-array mode and check `relatedRecord`. Intended result: row 1 has two resolved links, rows 2/3 have none; optional acyclicity should pass, required references should fail on rows 2/3. These are intended semantics, **not executed test results**. Delimiter-based multi-values, broadcasting composite components, shared-child identity and general OWL restrictions remain outside this protocol.
