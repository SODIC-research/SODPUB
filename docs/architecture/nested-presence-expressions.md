# Grouped and negated child-presence rules

Implemented in the local working tree after source version 1.144.2. **Functional/regression tests remain deferred at the maintainer's request.** See the [implementation note](../research/nested-presence-expressions-implementation-2026-10-16.md) for compilation and pending checks. Examples below describe intended behavior.

The child-model editor can now combine explicit text, decimal-range and nonempty criteria into nested AND/OR groups and negate a complete criterion or group. This affects whether a named child exists in a row. Primary entities remain present in every row; grouped primary-row class assignment and ontology inference are separate capabilities.

## Definition

Use `presence: { "mode": "expression", "expression": node }`. Each node has exactly one of these shapes:

| Node | Meaning |
| --- | --- |
| `{ "operator": "condition", "condition": criterion }` | Existing positional `columnIndex` plus exactly one of `equals`, `numericRange` or `nonempty: true`. |
| `{ "operator": "all", "operands": [node, ...] }` | Every operand must match. |
| `{ "operator": "any", "operands": [node, ...] }` | At least one operand must match. |
| `{ "operator": "not", "operand": node }` | Reverse the entire operand's boolean result, including a group. |

Limits are four node levels including the root, eight leaf-condition occurrences, 24 total nodes and one to eight operands per AND/OR group. NOT has exactly one operand. Unknown fields/operators, incomplete criteria, empty groups, excessive depth/counts and duplicate canonical operands within a group are refused. Different criteria may use the same column. The same criterion in different branches is permitted and counts once per occurrence against the leaf limit.

AND/OR operands are sorted by canonical serialized subtree after decimal-bound normalization. Structural sibling duplicates are rejected after this normalization, including reordered equivalent subgroups. Nested groups and double negation are preserved; the implementation does not flatten groups, apply De Morgan transformations or prove general logical equivalence.

The original flat AND/OR and nonempty-column formats remain available with unchanged limits, versions and report bindings. Own expression presence uses assessment `sodpub-nested-resources-5` on a primary parent and version 6 with `parentKey`. Models without their own expression retain methods 1–4, including a method-4 model beneath an expression-controlled ancestor; its exact ancestor review remains bound independently. The source context protocol and history/options schema version 1 are retained. Portable child-model template schema 1 accepts the new presence definition.

## Empty and invalid values

Text matches retain exact case/whitespace; `equals: ""` explicitly matches an empty cell. Nonempty means different from the exact empty string, including whitespace and tokens such as `NA`. No source values are rewritten.

A numeric range criterion is false for an empty cell, so **NOT of a numeric range is true for an empty cell**. Add an explicit nonempty criterion with AND when missing numbers must not match. Numeric intervals use the existing exact decimal comparison and supported lexical bounds.

Every nonempty numeric condition cell is checked across all original source rows, including negated branches, short-circuited AND/OR branches and rows with absent ancestors. Invalid decimal syntax blocks acceptance and core export regardless of the boolean result. Empty numbers are counted separately. Repeated numeric criteria in different branches contribute separate condition/value-occurrence counts; invalid-row counts remain unique per source row.

Inherited presence still requires every ancestor. Own node match counts concern all source rows before inherited presence; they can exceed the number of actually emitted children. Required/unique/literal checks apply only to emitted child rows. Excluded rows with nonempty mapped child values remain blocked rather than silently discarded, and zero-child models remain unacceptable.

## Editor and evidence

Choose **Grouped AND/OR rules with NOT**. Switching from an existing simple rule retains its criteria as expression operands. Use each node's kind selector to form subgroups or negate an operand, then add/edit/remove criteria. Structural actions that would exceed the budget are disabled. Changing a subtree to a condition can replace its operands; leaving expression mode starts a new simple rule. All changes require a fresh preview and confirmation.

Preview, history and RDF summaries show the canonical expression. Node paths are zero-based arrays in evidence, with the root `[]`; NOT's only operand uses index 0. The UI shows **Root** and one-based dotted paths such as `1.2`. Canonical sorting may change paths relative to the unconfirmed editor draft, so findings refer to the displayed canonical preview.

`presenceReport.conditionReport` retains the existing leaf counts/numeric findings, with `expressionPath` for expression leaves. Its additional `expression` report retains full root matches and at most 24 node match counts. Leaf matches are the unnegated criterion results; NOT nodes show the inverted result. Excluded-row examples/populated findings retain `expressionResults` for every node, including branches that would otherwise short-circuit. Numeric findings retain original row/column/leaf indices and node paths. Existing twenty-example limits, 512 KiB assessment, 1 MiB RDF preview, history bounds and original data-row numbering still apply.

The core exporter independently normalizes and rechecks the expression, numeric cells, ancestor/model/literal applicability and excluded-populated-row refusal. Generator `sodpub-instance-rdf-36` requires a fresh current export; old receipts remain immutable. Changed child-model decisions still stale dependent model and additional-relationship bindings. No additional publication approval is inferred.

## Explain any original source row

After checking a child model, use **Explain presence for any source row** to select an existing one-based data-row number, excluding the header. This works for every-row, nonempty, flat-condition and expression models, including failing previews and rows beyond the first twenty examples. The server recomputes the complete assessment under the source metadata lock and requires the exact preview/assessment revisions before returning a row explanation.

The report shows own criteria/node results, ancestor criteria and effective presence, missing ancestor keys, original mapped child-cell excerpts and excluded nonempty values. Invalid numeric condition occurrences are explicitly highlighted even when a negation makes the boolean expression true. Excerpts retain at most 200 UTF-16 units with a truncation marker. The whole response is bounded to 64 KiB; it retains schema `sodpub-nested-row-explanation-1`, observation time, source/CSVW hashes and preview bindings. It explains presence rather than independently approving all literal, ontology or dataset constraints.

`POST /api/jobs/:jobId/nested-resources/explain-row` accepts only `revision`, `assessmentRevision`, `definition` and integer `row`, using the existing completed-review, role and no-store requirements. Changed bindings return 409; invalid input/row or size limits return 400. It performs no review/ZIP mutation. The loaded report can be downloaded as a JSON observation; downloads do not renew a decision, and old observations are snapshots. A changed context clears current browser results and aborts outstanding requests. Model edits, imports, decisions and other workbench operations are blocked during the request.

## Grouped-address example

Create a job from [grouped-addresses.csv](../../examples/datasets/grouped-addresses.csv), import [nested-addresses.ttl](../../examples/ontologies/nested-addresses.ttl) and confirm a primary `Person` model using `id` and a people prefix. Import [grouped-address-template.json](../../examples/entity-models/grouped-address-template.json) as a child-model draft. It expresses:

```text
(status = active OR status = pending)
AND age >= 18
AND NOT(blocked = yes)
AND street is nonempty
```

The intended result is six primary people, two address children (original rows 1/2), eight entities and fourteen triples without primary literal/relationship assignments. Identifiers `001`/`002` and postcodes `01234`/`00001` retain lexical spelling. The empty age on row 6 fails the numeric criterion; it is not a malformed number. Check the canonical tree, node counts and row exclusions before confirming.

Changing row 4's age to `70x` should block acceptance even though `status = inactive` already excludes it. Setting `blocked = yes` on row 1 should trigger the excluded-populated-row refusal because its address cells remain populated. To inspect negated numeric emptiness, replace a leaf with NOT of a numeric criterion and examine the complete node report; add nonempty explicitly if that is the intended rule. These are intended outcomes, not executed tests.

## Negated group under a child parent

Use [nested-geography.csv](../../examples/datasets/nested-geography.csv), [nested-geography.ttl](../../examples/ontologies/nested-geography.ttl) and the primary/address setup from the [three-level geography example](nested-resources.md#three-level-geography-example). Instead of its original geolocation draft, import [negated-geolocation-template.json](../../examples/entity-models/negated-geolocation-template.json). Its own rule is `NOT(latitude = "" OR longitude = "")`, equivalent here to both cells being present, and its parent remains `address`.

This model uses assessment version 6. Confirm the reference-system child afterwards if desired. Intended hierarchy output stays nine entities/twenty-five triples, with original rows 1/3 carrying descendants. An address/coordinate absence still controls downstream presence; partially populated excluded coordinate rows remain refused. Ancestor review changes require confirmation from parents to descendants. No scenario was executed for this addition.

The same bounded expression engine now also supports [primary-row conditional classes](primary-row-class-expressions.md) through a separate reviewed workflow (tests deferred). Deeper/larger expression trees, arbitrary expressions/scripts, cross-row aggregate predicates and inferred ontology constraints remain outside this scope.
