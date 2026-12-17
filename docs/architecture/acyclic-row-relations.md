# Acyclic row relationships

The optional **Disallow cycles** rule checks a selected same-dataset relationship for closed reference paths, including self references. It uses fully constructed source/target IRIs, preserving exact single/composite identifiers. The default remains unchanged: cycles are allowed unless this rule is explicitly enabled and reviewed.

## Try the workflow

1. Review [cyclic-record-relations.csv](../../examples/datasets/cyclic-record-relations.csv), import [records.ttl](../../examples/ontologies/records.ttl), and save a row model using `id`, class `https://example.org/sodpub/records#Record` and an HTTP(S) prefix ending in `/`.
2. In **Check references between rows**, choose `relatedId` (`relatedid` after header normalization) and object property `https://example.org/sodpub/records#relatedRecord`.
3. Enable **Disallow cycles**, then check. Data rows 2 and 3 form the cycle `002 → 003 → 002`. The report counts one cycle and two cyclic references, with source/target row pairs `2 → 3` and `3 → 2`. Row 1 leads into the cycle but is not itself part of it. Row 4 has an empty reference.
4. Acceptance is blocked. An explicit rejection may be saved with reviewer/rationale. Fix the data through a fresh review, or change the rule and recheck before deciding. Checking alone never removes edges or edits CSV cells.

For a passing hierarchy, use [composite-record-relations.csv](../../examples/datasets/composite-record-relations.csv) with the ordered key `municipality`, `recordId` and reference columns `parentArea`, `parentId`. Its chain terminates at an empty reference. Enable the rule, check, explicitly accept and generate the local RDF export.

## Scope and evidence

`referencePolicy.acyclic: true` is accepted by the same-dataset check/review endpoints and selects `sodpub-row-relation-check-8`, including models with text conditions or other rules; models with numeric conditions select `sodpub-row-relation-check-9` and retain the same cycle enforcement. Canonical policy values bind the assessment token, review history and export evidence. Changing the rule clears the UI preview and requires a new check and confirmation. Retained rules are restored on selection and preserved on explicit removal. Omitting the flag or setting it to false preserves earlier policy versions and assessment shapes.

The report includes full-graph `constraintViolations.cycles` and `cyclicReferences`, plus at most 20 `cycleFindings` containing source `row` and `targetRow`. Rows are one-based data rows excluding the header. Findings contain actual edges inside cycles; inbound paths and terminal roots are excluded. A self edge is a one-node cycle. Missing targets retain `unresolved-targets` status precedence, while cycles among resolved edges remain visible. Traversal is iterative and visits each selected edge once, avoiding call-stack limits on long chains.

The graph is scoped to one ordered column selection. Different mappings are not combined, even when they share an RDF property. Two individually acyclic selections can therefore form a cycle in their union. This check is not an OWL constraint, a transitive closure export or a global graph validation.

Separate-dataset relationships do not load the target's outgoing relationships. Their UI does not offer this switch; requests with `acyclic: true` are rejected. No statement about cross-dataset or remote cycles is made.

**Empty endpoints are necessary:** in a finite same-dataset graph with exactly one resolved outgoing reference per row, at least one cycle exists. Combining required references in every row with acyclicity therefore cannot pass. For hierarchies, leave references optional for roots. Acyclicity already excludes self references; the separate no-self rule can remain useful without a general cycle ban.

RDF generator `sodpub-instance-rdf-20` independently checks each accepted acyclic selection before returning RDF. API preview, generation and current downloads also revalidate retained decisions. Old RDF/export receipts remain immutable; the generator change requires a fresh current export. No portal transfer or target-graph copying occurs.

## Verification (2026-10-13)

The targeted core/API regression run passed all 59 tests, covering cycle detection, conditional classes, row relationships, RDF generation and review persistence. Cycle cases include self references, inbound paths, composite lexical identifiers, a 30,000-row chain and capped findings. The target-relationship suite also passed all 13 tests after adding explicit checks for rejected cross-dataset acyclicity and compatibility with `acyclic: false`.

Both targeted browser scenarios passed: the same-dataset workflow blocks cyclic acceptance, then accepts, exports and restores an acyclic composite mapping; the cross-dataset workflow keeps the unsupported switch hidden. All workspace typechecks, the core/API builds and the frontend production build passed. The generated OpenAPI schema exposes the flag only for same-dataset relationships; 163 local documentation links were checked. These checks do not constitute a live portal integration test or an empirical study.
