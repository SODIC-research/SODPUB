# Grouped and negated primary-row class rules

Implemented locally after source archive 1.144.2. A conditional class rule can now contain a bounded expression of AND, OR and NOT. The same positional text, exact decimal and nonempty criteria used by child-presence expressions can add a class to a primary row entity. Existing simple text/numeric rules and their optional flat AND conditions remain supported.

## Workbench example

1. Complete CSV review for [conditional-records-grouped.csv](../../examples/datasets/conditional-records-grouped.csv), preserving the example values. Import [conditional-records.ttl](../../examples/ontologies/conditional-records.ttl).
2. Load **Row and entity model**. Select identifier `id`, primary class `https://example.org/sodpub/conditional#Record`, and an HTTP(S) subject prefix ending in `/`.
3. Expand **Reuse class rules as JSON drafts** and import [grouped-class-template.json](../../examples/ontologies/grouped-class-template.json). This fills the conditional rules only. Alternatively, add a rule, switch its structure to a grouped expression, choose class `https://example.org/sodpub/conditional#Special` and build `(status = active OR status = pending) AND age >= 18 AND NOT(blocked = yes)`.
4. Check the model. The intended matches are data rows **1, 2, 7 and 8**, excluding the header. `+018.00` meets the numeric bound without rewriting its source spelling; the empty age in row 6 does not match. Inspect actual types in the subject examples and expand the canonical node/condition counts. Enter reviewer/rationale, confirm and save.
5. Reload, check and accept `specialValue` for column `specialvalue`. Its domain is Special, and all four nonempty values occur on matching rows. Applying the property updates CSVW and requires renewed publication approval through the existing workflow.
6. Check and accept `related` for `relatedid`. All four references resolve between Special rows. Leave unique-target, complete-target-coverage and acyclicity requirements disabled for this fixture: two targets are reused, some dataset rows are unreferenced, and the first two rows form a cycle.
7. Preview and explicitly generate local instance RDF. The intended result is **8 primary subjects and 20 distinct triples**: 8 Record types, 4 Special types, 4 literals and 4 object links. Leading-zero subject identifiers remain unchanged. This is a synthetic manual fixture; these expected results have not been executed as functional tests.

To inspect a blocking case later, change row 4's age to `unknown` before completing its CSV review. Although its inactive status already fails the expression, the numeric branch must still be assessed. The intended preview has an invalid-number finding on original data row 4 and cannot be saved. No invalid number may produce a type through NOT or an alternative OR branch.

## Definition and bounds

The existing `conditionalClasses` array accepts both forms, sharing the total limit of **eight rules and four distinct uniform/conditional classes**. An expression rule contains exactly `classIRI` and `expression`; it cannot also contain legacy `columnIndex`, `equals`, `numericRange` or `and` fields.

```json
{
  "classIRI": "https://example.org/sodpub/conditional#Special",
  "expression": {
    "operator": "all",
    "operands": [
      {
        "operator": "any",
        "operands": [
          { "operator": "condition", "condition": { "columnIndex": 1, "equals": "active" } },
          { "operator": "condition", "condition": { "columnIndex": 1, "equals": "pending" } }
        ]
      },
      { "operator": "condition", "condition": { "columnIndex": 2, "numericRange": { "min": "18" } } },
      { "operator": "not", "operand": { "operator": "condition", "condition": { "columnIndex": 3, "equals": "yes" } } }
    ]
  }
}
```

Each expression has at most four levels including its root, eight leaf-condition occurrences and 24 total nodes. Each AND/OR group has one to eight operands; NOT has exactly one. Conditions contain a valid zero-based column position and exactly one of `equals`, `numericRange` or `nonempty: true`. Text comparison is exact, including whitespace, case and leading zeros; only the exact empty string is empty. Text comparison values and numeric operands have the existing 500-character bounds.

AND/OR operands are canonically sorted after normalization; identical canonical siblings, including equivalent decimal bounds and reordered equivalent subgroups, are refused. Distinct criteria can use the same column. Repeated criteria in different branches are separate occurrences. The implementation does not simplify double negations or decide arbitrary logical equivalence. Different matching rules still emit a given class only once.

The editor preserves a simple rule's conditions when converting it into an expression. Switching back to simple starts a new condition and retains the selected class; the displayed help explains this replacement. Any edit clears the preview and confirmation. Reload restores the saved structure without restoring reviewer inputs or confirmation.

## Numbers, negation and findings

Every numeric leaf is inspected across every original source row, including logically skipped AND/OR branches and negated operands. Invalid **nonempty** numbers block model saving, direct property compatibility and independent RDF generation. They do not count as matches of that expression class, regardless of the Boolean tree's result. Existing legacy numeric rules retain their earlier reporting and save behavior.

An empty numeric cell fails its range criterion, is counted separately, and can therefore match a negated range. Combine an explicit nonempty criterion with AND when a number must be present. Valid out-of-range numbers are not invalid numbers. Decimal comparison remains exact and does not rewrite CSV cells, datatypes or subject IRIs.

Each expression entry in `conditionalClassMatches` includes:

- `matchedRows`: rows that satisfy the expression and have no invalid nonempty numeric values in this rule;
- `numericInvalidRows`, `numericInvalidValues` and `numericEmptyValues`: full counts across all numeric condition occurrences;
- up to 20 `numericFindings`, with original one-based data row, zero-based column and condition index, canonical `expressionPath`, a value excerpt of at most 200 UTF-16 units and a truncation flag when needed;
- `expressionReport.conditions`: unnegated criterion counts and numeric counts per leaf occurrence;
- `expressionReport.nodes`: Boolean counts per canonical node, plus the raw full-expression `matchedRows` before the independent numeric guard.

Paths are zero-based operand positions, root `[]`, NOT operand `0`. The UI displays one-based dotted paths. Raw node counts may differ from actual class matches when numbers are invalid; the explanation distinguishes them, and the entire model remains blocked in that case. Identifier counts/issues retain their existing meaning.

## Portable drafts

`sodpub-conditional-class-template-1` envelopes contain `schemaVersion`, `rules` and `columns`. Column bindings contain exactly `columnIndex` and `name`, once per referenced position, in ascending order. All referenced names and positions must match the current source; extra, missing, duplicate or reordered bindings are refused. No automatic column remapping takes place. Unreferenced columns and entity identifier choices are not transferred.

The file is at most 1 MiB of strictly decoded UTF-8 JSON. It contains configured comparison values and class IRIs, not data-row snapshots, source hashes, reviewer identities or decisions. Core parsing normalizes rules against the current uniform classes; the frontend additionally requires every class to be explicitly declared in the selected retained ontology. Import replaces all conditional rule drafts, leaving the primary definition and uniform classes in place. Successful import clears preview/reviewer/rationale/confirmation; failed import preserves previous inputs. Pending file reads block competing edits/checks/saves and participate in the workbench's pending-input guards. Context changes and unmounting invalidate pending reads.

## Evidence and compatibility

Expression definitions use row-model method **7**, literal-applicability method **13**, same-dataset relationship method **12** and cross-dataset method **10**. These methods retain enabled literal/reference rules. Definitions without expressions preserve their earlier methods and report shapes. Named child links and additional child relationships use the actual primary row classes through the shared type checks.

Preview/save tokens, model histories, property application evidence, source/target relationship snapshots and RDF receipts bind the canonical definition. Existing model-change guards still require active imported literals to be removed first; dependent relationship and child evidence requires renewed checks. Generator **`sodpub-instance-rdf-36`** independently recomputes types and refuses invalid expression models. Current exports must be generated and confirmed again; older receipts remain retained.

This adds explicit local modeling. Inheritance, ontology alignment recommendations, OWL consistency checking, target-graph traversal and portal transfers are outside this extension. Core/API/frontend compilation is recorded in the [implementation note](../research/primary-row-class-expressions-implementation-2026-10-18.md). Functional/regression tests remain deferred at the maintainer's request.
