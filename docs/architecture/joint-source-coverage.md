# Joint outgoing-link coverage of primary entities

Implemented in the local working tree after archive 1.144.2. Functional/regression tests remain deferred at the maintainer's request. The [implementation record](../research/joint-source-coverage-implementation-2026-10-18.md) distinguishes compilation from pending runtime verification.

An optional export rule requires every primary row entity to emit at least one outgoing object-property link across the entire current source export. This supports alternative relationship columns: each individual mapping can permit empty references while their combined result must cover every primary entity. It complements [target coverage](target-coverage.md), [weak connectivity](connected-export.md), [joint target-use limits](joint-target-use.md) and [outgoing-target maxima](joint-outgoing-targets.md).

## Scope and observations

- The obligation applies to every primary subject from the complete reviewed source CSV, including rows with only literals, incoming-only links or no relationships. Conditional classes do not filter the obligation.
- One actual outgoing object-property link is sufficient, regardless of which accepted selection supplies it. Ordinary same-dataset, separate-target, primary-parent hierarchy and additional primary-to-child links can satisfy it. Repeated links do not increase coverage.
- Children and separate target entities gain no outgoing-link obligation. Child-to-primary links alone are incoming links for the primary endpoint. Omitted references, absent children, literals and `rdf:type` statements do not satisfy coverage.
- A self reference counts if the independently reviewed relationship rules permit it. All selected self-reference, cycle, incoming/outgoing maximum and connectivity criteria still apply.
- Only source-export links are observed. Target graphs are not traversed or copied, and an unused target row has no effect. This local rule does not establish semantic completeness or portal acceptance.

The preview always shows counts of primary entities with and without outgoing links. Missing outgoing links block export only when **Require at least one outgoing link per primary entity** is selected. Findings show up to twenty missing primary subjects in original one-based data-row order; full counts cover all source rows even when findings are truncated. Each finding includes its exact source IRI and original data row, excluding the header.

Use **Download loaded graph assessment as JSON** to retain the observation even when the selected policy blocks export. Schema `sodpub-combined-graph-observation-1` includes `observationOnly: true`, the loaded revision/generator, source/CSVW/application/review hashes, separate-target snapshot identifiers, candidate Turtle hash, selected policy/assessment and the bounded combined report. `graphPolicyPassed` is null when no policy was selected; it is not export approval. `downloadedAt` is the browser's file-download time, not a server validation timestamp. The snapshot contains entity IRIs and no RDF payload or reviewer confirmation. Downloading changes no job evidence, review decision or approval; later generation still requires an independently checked current preview and explicit confirmation. A failed local file download preserves the current preview and confirmation.

The graph analysis receives the explicit ordered list of primary source IRIs. Duplicate IRIs in that low-level input count once and retain their first supplied row position; the reviewed row model independently requires unique identifiers. No source obligations are inferred from edge endpoints. Selecting the rule without a known nonempty primary source context cannot pass. Normal RDF generation supplies the complete reviewed source list.

## Manual examples

1. Review [joint-source-coverage-complete.csv](../../examples/datasets/joint-source-coverage-complete.csv), preserving its lexical values, and import [combined-relations.ttl](../../examples/ontologies/combined-relations.ttl).
2. Save a row model with identifier `id`, class `https://example.org/sodpub/combined#Record` and a records IRI prefix ending in `/`. Leading-zero identifiers remain unchanged.
3. Check and accept `forward` with the imported `forward` property and `backward` with `backward`, both as same-dataset relationships. Leave the per-selection **required reference** rule disabled: each column is intentionally empty in two rows.
4. In local RDF export, enable the new joint outgoing-link requirement and load a preview. Intended result: all four primary entities are covered, with **four subjects and eight triples** (four types and four links). Optional incoming/outgoing maxima of one and weak connectivity can pass together. Joint acyclicity must remain disabled because the links form a four-entity cycle.
5. Confirm and generate. Load retained export history after revisiting the page; the requirement remains visible. Current downloads independently recompute and enforce the retained rule.

Repeat with [joint-source-coverage-incomplete.csv](../../examples/datasets/joint-source-coverage-incomplete.csv). The intended graph has **four subjects and seven triples**. Primary data row 4 (`004`) has an incoming link but no outgoing link. The graph is weakly connected and acyclic, but the selected new coverage rule blocks export and identifies original data row 4. Disabling the new rule and obtaining a new preview permits export under the ordinary prerequisites. These expected results are derived from the fixtures; they have not been executed as functional tests.

Every finite nonempty graph in which all vertices have an outgoing edge contains a cycle. Consequently, requiring both joint acyclicity and outgoing coverage cannot pass when every target is another primary entity from the same dataset. The combination can pass with links ending in emitted children or separate local targets, which do not inherit the primary coverage obligation. A selected outgoing maximum of zero likewise conflicts with outgoing coverage for any nonempty primary source.

## API and evidence

Use `GET /api/jobs/:jobId/instance-rdf/preview?requireOutgoingReferences=true`. Only one literal `true` or `false` is accepted; omitted/false disables the rule. Repeated, array, object, empty, numeric and other malformed values are refused. Combine with the existing `acyclic`, `connected`, `maxIncomingSources` and `maxOutgoingTargets` parameters. A failed selected rule remains inspectable with `exportable: false`.

Confirm through `POST /api/jobs/:jobId/instance-rdf/export` using the exact preview `revision`, actor, confirmation and all selected policy fields:

```json
{
  "requireOutgoingReferences": true,
  "maxIncomingSources": 1,
  "maxOutgoingTargets": 1,
  "connected": true
}
```

This object is the request's `graphPolicy`, not the entire export body. The policy is normalized into the existing stable field order with the new flag appended; false is omitted. Policy changes invalidate the preview binding. The source/target locks, completed-review and role requirements, no-store responses, output limits and independent reference/model checks continue to apply. A matching failed policy is refused before new export files are retained.

Combined report **`sodpub-combined-relation-graph-5`** includes `primarySourceCoverage`:

```json
{
  "sourceEntities": 4,
  "withOutgoingReferences": 3,
  "withoutOutgoingReferences": 1,
  "findings": [{ "row": 4, "sourceIRI": "https://example.org/records/004" }]
}
```

When selected, assessment **`sodpub-combined-graph-policy-5`** retains these counts/findings and combines their result with all other selected rules. Missing or malformed coverage evidence is refused. Policies without this flag retain methods 1–4 and their existing assessment shapes; their historical reports need no new coverage field.

Generator **`sodpub-instance-rdf-36`** includes the updated report and independently enforces a supplied policy. The API computes an inspectable preview first, binds the selected policy to confirmation, enforces it before artifact creation and revalidates the retained policy on current download. The choice is specific to that export revision; it creates no persistent dataset default. Current exports require a fresh preview/confirmation; old receipts remain retained. Selecting the rule changes neither CSV/CSVW nor mapping/child decisions or publication approvals.
