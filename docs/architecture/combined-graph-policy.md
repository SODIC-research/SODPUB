# Joint acyclicity for a confirmed RDF export

The RDF workbench can now require all confirmed object relationships in one source export to be jointly acyclic. This includes cycles formed across several individually acyclic property/column selections. The option is explicitly chosen for an export revision, bound to its preview and retained with the export confirmation.

## Workflow

1. Prepare the two reviewed selections from the [combined relationship example](combined-relation-graph.md#example-workflow).
2. In **Export RDF row entities**, enable **Require all relationships in this export to be jointly acyclic** and load a fresh preview.
3. The example contains a joint cycle. Findings remain visible, `exportable` is false and generation is blocked. Individual selection-level acyclicity does not satisfy the joint rule.
4. Review/remove the affected relationship selection, or deliberately choose a different export policy. Changing the option clears preview, current export controls and confirmation. Entered reviewer text can be reset with **Reset export inputs** before editing other model data.
5. Reload the intended preview and confirm a passing export. Its receipt records `graphPolicy: { acyclic: true }` and a passing policy assessment. Download rechecks that retained policy against current reviewed source data and links.

The rule applies to the selected export revision. It does not install a permanent dataset default. On a later visit, choose the desired policy again before previewing and confirming an export. Different policy selections produce different revisions even when the RDF bytes are identical. Historic receipts remain retained.

## Scope

The option uses the existing [combined source-relationship analysis](combined-relation-graph.md). All active, validated object mappings from the source job participate, with multiple outgoing properties and self loops. Separate targets remain referenced sink nodes; their own relationships are not traversed. Literal properties and class assertions do not create connectivity edges. Existing domain/range, reference, cardinality and per-selection cycle rules still apply.

This includes confirmed child hierarchy links and [additional child relationships](nested-relations.md). A child-to-primary link can close a cycle through its hierarchy even when each separately reviewed column selection is acyclic. The historical verification below predates these child additions; their functional/regression tests remain deferred.

A cyclic group causes failure, including a self loop. A graph with no object relationships passes the joint rule vacuously; the existing export still requires a valid row model and at least one reviewed literal assignment or relationship. This rule concerns the selected directed source graph, not remote graphs, ontology property-chain inference or a workspace-wide cycle proof.

## API

- `GET /api/jobs/:jobId/instance-rdf/preview?acyclic=true` returns the analysis plus the chosen policy, `graphPolicyAssessment` and `exportable`. A failed policy returns a usable preview rather than hiding the findings. Omitted `acyclic` or `acyclic=false` uses the ordinary unconfigured export. Other query values are rejected.
- `POST /api/jobs/:jobId/instance-rdf/export` accepts the exact preview revision, reviewer/confirmation and optional `graphPolicy: { acyclic: true }`. The policy must match the preview. Changed policy produces a revision conflict; a matched but failing policy is rejected before any export directory or receipt is created.
- `GET /api/jobs/:jobId/instance-rdf/download?revision=...` reads the retained policy and revalidates it under the existing source/target locks. It needs no separate policy query. Damaged policy/assessment evidence is rejected. Source/review changes invalidate the current download; regenerating requires a new preview and confirmation.

`graphPolicy` accepts boolean `acyclic`, boolean `connected` and optional integers `maxIncomingSources` and `maxOutgoingTargets` from 0 through 100000. The optional [connectivity rule](connected-export.md) requires one weakly connected component including all source rows. See the [joint incoming-source limit](joint-target-use.md) and [outgoing-target limit](joint-outgoing-targets.md) for counting and combined-policy behavior. False without a maximum and an empty object normalize to an omitted policy. Unknown fields and malformed values are rejected. Export confirmation records the reviewer using the existing local actor model; it does not establish independently authenticated identity.

## Enforcement and evidence

Policy assessments retain method 1 for acyclicity, method 2 with incoming-source limits and method 3 with connectivity. Selecting the new outgoing-target maximum uses `sodpub-combined-graph-policy-4`, retaining all other selected assessments. The canonical policy, `passed` and cycle counts remain bound to confirmation. Enabled policy receipts include the passing assessment and `exportable: true`. Repeat exports validate the retained receipt and preserve its original actor/timestamp. The default path keeps existing behavior when the option is omitted. The historical verification below does not cover the new outgoing-target limit.

Core RDF generation independently supports the same joint rule and refuses cyclic serialization when it is supplied. The API computes a preview assessment without enforcing that extra gate, then enforces it before retaining an export. The initial policy used RDF generator `sodpub-instance-rdf-20`; current generator `sodpub-instance-rdf-36` also supports named child resources, joint incoming-source limits, optional source graph connectivity, reviewed literal lengths and lexical rules. Functional tests of the latest lexical extension are deferred. Generate fresh current exports after a generator change. The RDF content remains based on the same reviewed assignments. CSV, CSVW and publication approval are not changed by this local export option.

## Verification (2026-10-15)

24 targeted core tests and five filesystem-backed service scenarios passed, covering policy normalization, joint/self cycles, independent core enforcement, revision binding, blocked artifacts, retained successful policy assessments, repeat exports, downloads, damaged receipts and source-change invalidation. Two real API/browser workflows passed the visible cycle gate, changed-selection reset, failed export requests, passing confirmation/download and the existing separate-target workflow. Workspace typechecks, core/API/frontend builds and OpenAPI generation passed. The combined example failed with the joint cycle and passed after removing its closing selection; 329 local documentation links resolved. These checks establish local behavior, not remote or workspace-wide graph validity.
