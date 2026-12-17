# Combined analysis of reviewed relationships

The RDF preview now analyzes all confirmed object relationships from one source job together. Several individually acyclic column selections can form a cycle when followed jointly. The report shows cyclic groups, affected entities and the source references inside those groups, with the actual property, columns and source/target IRIs.

Confirmed child hierarchy links and separately [reviewed additional child relationships](nested-relations.md) participate as actual edges. Additional-link findings retain their relationship key and child model keys, with original source rows. The example below and its historical verification predate these child-model additions; their functional/regression tests remain deferred.

## Example workflow

1. Upload [combined-relations.csv](../../examples/datasets/combined-relations.csv), preserving the cell values during CSV review.
2. Import [combined-relations.ttl](../../examples/ontologies/combined-relations.ttl). Save a row model with identifier `id`, class `https://example.org/sodpub/combined#Record` and a prefix such as `https://example.org/records/`.
3. Review `forward` against `ex:forward` as a same-dataset relationship. Enable **Disallow cycles**, check and accept. It contains `a → b` and `c → a`, with no cycle within that selection.
4. Review `backward` against `ex:backward` with the same rule. Its single edge `b → a` is also acyclic.
5. Load the RDF preview. **Combined relationship analysis** shows one cyclic group containing `a` and `b`: two cyclic references and two distinct cyclic object statements. The incoming `c → a` edge is outside that group, although it contributes to overall participating-entity and reference counts. The findings identify both columns and properties.
6. Review the joint graph's meaning and generate the confirmed export. The combined report is retained in the export receipt. Removing either mapping opens the cycle; regenerate the preview to see zero cyclic groups. The previous current download becomes invalid, while its original export receipt remains retained.

The combined report supports domain review. Existing acyclicity rules continue to enforce each explicitly reviewed relationship selection separately. The default analysis adds no automatic rejection. An optional [joint acyclicity export policy](combined-graph-policy.md) now enforces the combined rule for an explicitly selected export revision. Broader workspace/target-graph constraints remain open. Cycles across different properties can be meaningful and need interpretation.

## Report meaning

[Primary-source outgoing-link coverage](joint-source-coverage.md) now additionally reports every original primary entity with/without an outgoing object-property link, including incoming-only rows. An optional revision-bound export rule requires complete primary coverage across alternative properties; children and separate targets gain no new obligation. Full counts and original-row findings are available with functional tests deferred.

`combinedRelations` is present for every source RDF export, including literal-only exports. Its current method is `sodpub-combined-relation-graph-5`, retaining [weak connectivity with isolated source rows](connected-export.md), [joint incoming-source counts](joint-target-use.md) and adding [joint outgoing-target counts](joint-outgoing-targets.md) to the original cycle report. Outgoing counts and the optional export bound await functional/regression tests; the historical verification below predates them.

| Field | Meaning |
|---|---|
| `participatingEntities` | Distinct source/target IRIs occurring in actual resolved references. Isolated typed rows are excluded. |
| `resolvedReferences` | Resolved object-link occurrences, including selected reference cells, confirmed hierarchy links and separately reviewed child relationships, matching emitted-reference counting. |
| `distinctRelations` | Distinct source/property/target RDF statements, after deduplicating equivalent occurrences. |
| `cyclicGroups` | Strongly connected groups containing multiple mutually reachable entities or a self loop. This does not enumerate every possible simple cycle. |
| `cyclicEntities` | Entities in those groups. Incoming/outgoing tails are excluded. |
| `cyclicReferences` | Source-reference occurrences whose endpoints belong to the same cyclic group. |
| `cyclicRelations` | Distinct RDF object statements inside cyclic groups. |
| `findings` | At most 20 cyclic reference occurrences in export traversal order, with source row, property, columns, IRIs, optional separate-target job ID and optional child relationship/model keys. |
| `outgoingTargets` | Distinct resolved target IRIs per source entity across all properties; positive-count source total, maximum, full `{ targets, sources }` distribution and at most 20 source examples. |
| `primarySourceCoverage` | Complete primary subject count, subjects with/without outgoing object-property links and up to 20 missing-link findings with original one-based data row and source IRI. |

Column indices in evidence are zero-based; the UI displays one-based columns. Source data rows are one-based, excluding the header. JSON contains full IRIs; the existing preview/export size limits still apply. Parallel properties and multiple outgoing edges are supported. Different properties with the same endpoint pair contribute distinct RDF statements, while equivalent repeated occurrences remain separate source references.

## Scope and evidence

Only active, validated relationships participate. Existing model, domain/range, reference and cardinality gates are enforced before a report can be returned. Literal properties and class assertions are excluded from this connectivity analysis. Direction follows source to target, regardless of any ontology annotations.

Separate target entities appear as referenced nodes, but their own relationships are not loaded or traversed. This bounds the report to the current source export. There is no remote traversal, target graph copying, inference, property-chain interpretation or workspace-wide cycle claim.

The implementation uses iterative strongly connected component traversal, supporting up to 100000 resolved references under the existing export statement limit. It avoids recursive traversal for long chains. Every edge contributes to counts; only findings are capped. A source row can appear in multiple findings when different selections participate in a cycle.

The initial joint-policy extension used RDF generator `sodpub-instance-rdf-20`; current generator `sodpub-instance-rdf-36` also includes child hierarchies and their separately reviewed additional links. It retains the combined report in preview/export evidence and binds its generation policy into the export revision. Generate a fresh current export after a generator change. Review/source/target changes continue to invalidate current downloads; historical receipts remain immutable. No CSV, CSVW or portal mutation is added by loading the report.

## Verification (2026-10-15)

25 targeted core checks passed, including branching directed graphs, combined cycles, self loops, inbound tails, duplicate reference versus RDF-statement counts, finding bounds and iterative traversal of a 20001-entity chain. Existing literal, cardinality, coverage and RDF behavior also passed. Two real API/browser workflows passed combined-cycle findings, individually acyclic selections, retained export evidence, removal, invalidated current downloads and unchanged historic receipts, alongside the separate-target workflow. Workspace typechecks, core/API/frontend builds and OpenAPI generation passed. The included example reproduced its expected cyclic group and excluded the inbound tail; 321 local documentation links resolved. These checks establish local implementation behavior, not empirical effectiveness or workspace-wide graph validity.
