# Joint incoming-source limit for RDF exports

An RDF export can explicitly limit how many **different source subject IRIs** reference the same target IRI across all exported object properties. Per-selection target counts remain independent. This additional option catches convergence across different reviewed mappings.

## Example

1. Upload [joint-target-use.csv](../../examples/datasets/joint-target-use.csv) and preserve its cell values during review.
2. Import [combined-relations.ttl](../../examples/ontologies/combined-relations.ttl). Save a row model with identifier `id`, class `https://example.org/sodpub/combined#Record` and prefix `https://example.org/records/`.
3. Check and accept `forward` against `ex:forward` and `backward` against `ex:backward`. Each selection can independently satisfy unique-target use: the first emits `a -> c`, the second `b -> c`.
4. In **Export RDF row entities**, enter **Maximum distinct source entities per target** = `1`, then load the preview. It reports target `c` with two different sources and blocks generation.
5. Choose `2` and reload. The selected maximum passes. The optional joint acyclicity rule can also be selected; both must pass. Confirm the intended policy and export.
6. Reload the page and load [retained RDF exports](instance-rdf-history.md). The confirmed maximum remains visible. Download revalidates it; generating again requires choosing the intended policy before preview and confirmation.

The German interface provides the same controls and explanations. An empty maximum disables the rule. The accepted range is integer `0` through `100000`; zero forbids all nonempty object references. Invalid input prevents loading the preview. Changing the maximum clears the previous preview, export controls and confirmation.

## Counting and scope

- Count different source IRIs, rather than properties, cells or RDF statements. Several properties or duplicate mapping occurrences from the same source to the same target count once.
- Group by the exact resolved target IRI, including references to separately reviewed local target datasets. Identical target IRIs are grouped together regardless of which mapping/job provided them.
- Include self references as one source. Self references are rejected only when a separately selected self-reference or acyclicity rule requires it.
- Include only actual nonempty resolved object references emitted from this source job. Literal values, class statements, empty references and unused targets contribute no counts.
- Do not traverse relationships belonging to target jobs, infer OWL cardinality or install a persistent dataset default. Other reference, literal and row-model requirements still apply.

Confirmed hierarchy links and [additional child relationships](nested-relations.md) contribute actual source/target subject IRIs. Different children count as different sources even when they originate from one CSV row; repeated properties from the same child to the same target count once. These child additions await functional/regression tests; the linked historical verification predates them.

## API and evidence

`GET /api/jobs/:jobId/instance-rdf/preview?maxIncomingSources=1` selects the limit. Combine with `acyclic=true` if desired. Omit the parameter to disable it. Malformed, repeated, signed, fractional, noncanonical or out-of-range query values are rejected. A failing policy returns a usable preview with `exportable: false`.

Confirm using `POST /api/jobs/:jobId/instance-rdf/export` with the exact `revision`, `actor`, `confirmed: true` and `graphPolicy: { maxIncomingSources: 1 }`, optionally also `acyclic: true`. A policy/revision mismatch returns 409; a matching but failing policy returns 400 before retaining an export. The existing authenticated no-store routes and source/target locks apply. Current downloads read the retained policy and independently revalidate it.

Combined graph report `sodpub-combined-relation-graph-2` adds `incomingSources`: number of targeted entities, maximum observed count, the full count distribution (`sources`, `targets`) and at most 20 target examples, ordered by descending count and then exact IRI. Full violation counts come from the distribution, not just the example list. These counts are prepared from all resolved references, with the existing 100,000-reference limit.

With a maximum selected, assessment `sodpub-combined-graph-policy-2` records the selected/observed maximum, total targets above it and at most 20 violating targets. Acyclicity-only assessments keep version 1. The initial incoming-source change used RDF generator `sodpub-instance-rdf-21`; current generator `sodpub-instance-rdf-36` additionally includes named child resources, [source graph connectivity](connected-export.md), [reviewed literal lengths](literal-length.md) and [lexical rules](literal-lexical.md). Tests for the latest lexical extension remain deferred. Generator versions bind the updated report into new revisions; old receipts stay unchanged and require a fresh current export. CSV, CSVW and publication approval are unchanged.

See the [local verification record](../research/joint-target-use-verification-2026-10-15.md) for commands and coverage.
