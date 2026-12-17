# Connected source RDF exports

The RDF preview reports weakly connected components of the selected source export graph, including source rows that emit no relationships. An optional explicit export rule requires exactly one component. The same rule can be combined with [joint acyclicity](combined-graph-policy.md) and [joint incoming-source limits](joint-target-use.md).

## Example workflow

1. Upload [connected-export.csv](../../examples/datasets/connected-export.csv) and preserve its values during review.
2. Import [combined-relations.ttl](../../examples/ontologies/combined-relations.ttl). Save a row model using `id`, class `https://example.org/sodpub/combined#Record` and prefix `https://example.org/records/`.
3. Review and accept only `forward` against `ex:forward`. This emits `a -> b`; row `c` is still a source entity, but its relationship is not yet mapped.
4. Load the RDF preview. **Export graph connectivity** reports two separate components, one isolated entity and two entities in the largest component. Expand the component examples to inspect their representative IRIs.
5. Select **Require one connected export graph (ignore edge directions)** and reload. The failed policy remains inspectable but generation is blocked.
6. Review and accept `backward` against `ex:backward`, adding `c -> b`. Reload the intended preview with connectivity selected: there is now one component and no isolated entities. It can also pass joint acyclicity and a maximum of two different sources per target.
7. Explicitly confirm the intended export. After reloading the page, the [export history](instance-rdf-history.md) still shows the confirmed connectivity rule, and current downloads independently revalidate it.

The German and English interfaces provide equivalent controls. Changing the selection clears the previous preview, current export controls and confirmation. No connectivity rule is enabled by default.

## Meaning and limits

Weak connectivity ignores edge directions: a path may follow relationships forwards or backwards. A graph with `a -> c` and `b -> c` is connected, even though `a` cannot reach `b` by a directed path. This does not establish strong connectivity, domain completeness or semantic correctness.

The vertex set contains every reviewed source subject IRI plus actually referenced target IRIs. Literal values and class IRIs are not vertices. Separate target jobs contribute only referenced IRIs, excluding unused target rows and their own relationships. Exact equal target IRIs are grouped together. All validated object properties contribute edges; repeated source/target pairs do not change components.

Confirmed child subjects are included through their hierarchy links. [Additional child relationships](nested-relations.md) can connect different root/child trees through exact identifier references; same-row links stay within their tree. Absent children do not become vertices. These child additions await functional/regression tests; the linked historical verification does not cover them.

An isolated entity has no incoming or outgoing object reference. A self loop is not classified as isolated; a separately selected cycle rule still rejects it. One source row with literals and no relationships forms one component and passes connectivity. Several such rows form separate components and fail. An empty graph has zero components and fails; ordinary row-model/export prerequisites also remain in force.

The analysis uses iterative traversal, bounded by 100,000 references and 100,000 source entities. It reports full entity/component/isolated counts and the largest component, with at most 20 component examples. Each example contains the lexicographically smallest exact IRI of that component, its size and whether it is isolated; examples are ordered by representative IRI. They are examples rather than complete member lists.

## API and retained evidence

`GET /api/jobs/:jobId/instance-rdf/preview?connected=true` returns the selected policy, `graphPolicyAssessment` and `exportable`. Omitted `connected` or `connected=false` disables the rule. Invalid or repeated query values are rejected. Combine with `acyclic=true` and/or `maxIncomingSources=<integer>` as required.

Confirm through the existing export endpoint using the exact preview revision, actor, confirmation and `graphPolicy: { connected: true }`, plus any other selected rules. A changed policy returns 409; a matching failed policy returns 400 before an export is retained. Current downloads revalidate the policy read from the receipt. Role checks, no-store responses and ordered source/target locks remain in place.

Combined graph report `sodpub-combined-relation-graph-3` adds `connectivity: { entities, groups, isolatedEntities, largestGroup, findings }`. It is included for every generated source graph, including literal-only exports. `participatingEntities` continues to count only endpoints of actual references. Connectivity-selected assessments use `sodpub-combined-graph-policy-3`; other policies retain assessment version 1 or 2.

The connectivity change introduced RDF generator `sodpub-instance-rdf-22`; current generator `sodpub-instance-rdf-36` also supports named child resources, [reviewed literal lengths](literal-length.md) and [lexical rules](literal-lexical.md). Tests for the latest lexical extension remain deferred. Generator changes require new current exports. Old receipts remain unchanged. The rule changes neither CSV/CSVW nor publication approval and does not publish or traverse target graphs.

See [local verification commands and results](../research/connected-export-verification-2026-10-15.md).
