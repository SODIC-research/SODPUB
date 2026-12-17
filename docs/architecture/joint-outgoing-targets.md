# Joint outgoing-target limit for RDF exports

Implemented in the local working tree after version 1.144.2. **Functional/regression tests are deferred at the maintainer's request.** See the [implementation note](../research/joint-outgoing-targets-implementation-2026-10-16.md) for compilation and pending checks.

An RDF export can explicitly limit how many **different target IRIs** any source entity references across all exported object properties. This complements [incoming-source limits](joint-target-use.md), [joint acyclicity](combined-graph-policy.md) and [weak connectivity](connected-export.md). Every selected rule must pass; none is a permanent dataset default.

## Counting

- Group links by exact source IRI and count distinct resolved target IRIs, regardless of property or selection. Two properties from the same source to the same target count once.
- Include primary entities and emitted children as sources, and all validated ordinary, cross-dataset, hierarchy and additional child links. Different child IRIs are different targets even when they originate from the same CSV row.
- Count self references as one target; separately selected self/cycle rules still apply. Exact equal IRIs remain one graph entity regardless of which target job provided them.
- Include only actually emitted nonempty links. Literal/class values, omitted references, absent children and unused separate targets contribute no counts. Entities with no outgoing link are outside the positive-count distribution and cannot exceed a nonnegative maximum.
- Include reviewed [cross-dataset child-source links](cross-dataset-child-sources.md) under the actual child source IRI. Traverse only the current source export; relationships inside separate target jobs are not loaded. No inferred OWL restriction, grouped identity or workspace-wide graph proof is added.

The accepted integer range is 0 through 100000. Zero forbids all nonempty object links, including hierarchy links. A literal-only graph can pass zero; ordinary export/model prerequisites still apply. Empty input disables the rule.

## Example

1. Upload [joint-outgoing-targets.csv](../../examples/datasets/joint-outgoing-targets.csv), preserving values during review, and import [combined-relations.ttl](../../examples/ontologies/combined-relations.ttl).
2. Confirm class `Record`, identifier `id` and a records prefix. Check/accept `forward` with property `forward` and `backward` with property `backward` as same-dataset relationships. Their optional empty references remain omitted.
3. In **Export RDF row entities**, enter **Maximum distinct targets per source entity** = 1 and load a preview. Intended finding: source `a` has distinct targets `b` and `c`; export is blocked even though each individual selection has only one reference.
4. Choose 2 and reload. The intended graph also passes joint acyclicity, connectivity and an incoming-source maximum of 1. Confirm the exact policy and generate the export.
5. Load export history after revisiting the page; the retained outgoing bound remains visible. Current downloads independently recompute and enforce the retained policy.

Without other mappings, intended output is three entities and five triples. If both properties instead point from `a` to `b`, the outgoing count for `a` is one; `c` becomes isolated, so connectivity remains independently unsatisfied. These outcomes are described examples and have not been executed.

## API and evidence

`GET /api/jobs/:jobId/instance-rdf/preview?maxOutgoingTargets=1` selects the bound. Combine with `acyclic=true`, `connected=true` and/or `maxIncomingSources=<integer>`. Omit to disable. Noncanonical, repeated, malformed, signed, fractional and out-of-range query values are rejected. A failing rule returns an inspectable preview with `exportable: false`.

Confirm through `POST /api/jobs/:jobId/instance-rdf/export` using exact `revision`, actor/confirmation and `graphPolicy: { maxOutgoingTargets: 1 }`, including all other selected flags. A changed policy conflicts; a matching failed policy is refused before retaining artifacts. The existing completed-review, role, no-store and ordered source/target lock requirements apply. Current downloads read the policy from the retained receipt and revalidate it independently. Core RDF generation also refuses a failing supplied bound.

Combined report `sodpub-combined-relation-graph-5` adds `outgoingTargets`: positive-count `referencingEntities`, maximum observed count, full distribution entries `{ targets, sources }` and at most twenty `{ sourceIRI, targets }` examples. Examples sort by descending target count, then lexical source IRI. Counts cover all resolved references under the existing 100000-reference limit; limiting examples does not truncate the violation count.

When the new maximum is selected, assessment `sodpub-combined-graph-policy-4` retains selected/observed maxima, full `aboveMaximum` source count and up to twenty violating examples, alongside any incoming/cycle/connectivity assessments. Without this option, earlier policy methods 1/2/3 and canonical policy field order remain unchanged. A selected outgoing limit requires outgoing report evidence; missing evidence is refused.

Generator `sodpub-instance-rdf-36` binds the updated report into export revisions. New current exports require a fresh confirmation; older immutable receipts remain retained. Historical receipts without the new option can still be assessed by their existing policies. CSV/CSVW, child-model reviews and publication approval are unchanged by selecting this local export policy.
