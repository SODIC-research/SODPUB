# Explicit local named ontology equivalence

Unreleased source implementation, **28 October 2026**. This extends the reviewed ontology/mapping workflow with a separately chosen interpretation of local named equivalence axioms. No new parser, graph/proof/guard, import/check/apply/export/revalidation, API/browser or example path has been exercised as verification. See the [implementation record](../research/ontology-equivalence-implementation-2026-10-28.md).

## Choose and retain a separate policy

The separate [explicit source-bundle workflow](ontology-bundles.md) can construct one confirmed derived source from two to four selected originals and retain their exact bytes and named-statement origins. Individual imports still do not incorporate unrelated files automatically. Bundle source IDs extend path evidence without changing the equivalence-only policy's logical subset.

The ontology form now offers direct declarations, the existing [named RDFS hierarchy mode](ontology-hierarchies.md), and **named local hierarchies and equivalences**. Direct remains the default. Select the mode before preview, inspect its source/properties/paths, and confirm the exact preview before saving. Changing the mode clears the unfinished preview/confirmation and participates in existing dirty/busy/navigation/account guards.

Policy `sodpub-named-equivalence-1`, API value `hierarchyMode: "named-equivalence"`, interprets only named `owl:equivalentClass` and `owl:equivalentProperty` endpoints in one retained local Turtle source, alongside named RDFS subclass/subproperty paths. The [OWL RDF-based semantics](https://www.w3.org/TR/owl2-rdf-based-semantics/#Semantic_Conditions_for_Equivalence_and_Disjointness) define these equivalences through equal class/property extensions. The implementation therefore admits traversal in both directions and mixed transitive named paths. It does not assert that the endpoint IRIs identify the same RDF term.

The import ID hashes the exact original source SHA-256, normalized base and selected method version. New records retain the actual mode. Existing direct/RDFS IDs, recorded policies and saved sources are not rewritten. Reads reconstruct the inspection under the recorded mode, including an import saved with identical source bytes under a different policy. Existing model/source/target/revision rules still require an explicit reviewed model and renewed dependent decisions where applicable.

## Meaning of the inspection

Class proofs can establish a required named domain/range through declared subclasses and named class-equivalence links. A property can collect domain/range requirements from its named superproperties and equivalent properties; duplicate terms are deduplicated, while different requirements still apply together. Property kinds are not inherited: an object relationship still needs the chosen property's explicit object-property declaration. Multiple distinct literal ranges remain unsupported; the mode does not normalize datatype aliases or introduce new lexical rules.

The context retains original directed RDFS edges and original directed equivalence axioms separately. A deterministic shortest reachability path is selected. Each new-mode class/property proof identifies `fromIRI`, `toIRI`, predicate and `declared-edge` or `equivalence-symmetry`. A reverse step refers to the original axiom with its endpoints reversed; it is not presented as an original source triple. When one pair has several possible explanations, declared RDFS edges take precedence, then declared equivalence, then a symmetry step. Examples remain bounded to the existing 12 class proofs per side/assessment.

The literal assessment's inference-use flag now reads the complete membership result. It can therefore acknowledge a required derived path outside the displayed proof examples, including when some other requirement remains unproven. The example cap does not decide this diagnostic flag; literal values, assignments and emitted terms are unaffected.

The frontend exposes the selected policy in model-class choices and literal/relation evidence, declared equivalence lists, effective-vs-direct domain/range and per-step predicates/direction. The import preview displays at most 20 axioms per kind and labels that display bound; the accepted context retains all admitted axioms. Internal property shortlists carry the actual reasoning mode but retain their existing name-scoring method, deterministic ordering and explicit application. This is separate from the maintainer's scientific survey ranking of SODPUB versus other tools.

All ordinary literal, primary/child/shared/nested entity, same-dataset and cross-dataset relationship paths use the same selected source/target contexts. An enabled source does not enable inference for a direct target. Matching source bytes/base/method remain required where models share an ontology. A saved different import contributes no axioms implicitly. No external ontology is fetched or merged.

## Deliberate limits

The separate [named-disjointness policy](ontology-disjointness.md) adds explicit local class-conflict checks with its own import/method identity and reviewed-model gates. This does not change the equivalence-only policy described here or turn a positive reachability result into a consistency judgment.

This is positive named reachability for the existing application checks. It does not implement full OWL reasoning/consistency, disjointness, class expressions/restrictions, built-in top/bottom semantics, datatype-definition validation/normalization, inverse/chain rules, individual identity/sameAs, cross-file inference or automatic semantic alignment judgments. A positive domain/range path is not an independent claim that the complete ontology or dataset is logically consistent or semantically correct.

Unnamed/complex class-equivalence axioms are reported and supply no positive edges. Named property endpoints attached to unsupported complex equivalence expressions join the existing blocked-property set; their named descendants/equivalent paths cannot receive a positive applicability assessment. Unsupported direct domains/ranges retain their existing unassessed behavior. Only explicitly declared selectable classes are offered as model classes; a merely mentioned endpoint is not silently promoted into that selection list.

RDF output continues to emit explicitly reviewed types and chosen predicates. It does not replace either IRI, emit equivalence/ancestor/schema closure triples or silently apply a mapping. Source Turtle and interpretation evidence remain in retained imports and package/review evidence. Existing metadata approvals/publication gates and the explicit ZIP refresh requirement remain in force.

## Bounds and compatibility

Original import limits remain **256 KiB UTF-8 Turtle**, **10,000 statements**, **200 explicitly declared selectable classes**, **200 inventoried properties**, **20 retained imports/job**, **1 MiB inspection**, and **2 MiB retained source/inspection record**. The combined directed graph, including reverse equivalence links, must fit **400 class nodes / 200 property nodes / 1,000 directed edges of each kind / 32 links per shortest path**. Each original equivalence-axiom list is independently bounded to 1,000 entries. Existing **200 terms** per subject/predicate/effective constraint set and **2,000 characters/IRI** apply. Bounds reject the complete import, never a silently partial graph.

New proof details can reach existing model/history/response limits earlier. Context-local index caching bounds repeated graph construction, and visited traversal terminates cycles. No class/component is declared inconsistent merely because a cycle exists. Source report and serialized metadata are not an OWL entailment closure or a complete derivation archive.

The request schema and internal shortlist reasoning-mode enum now include `named-equivalence`. Original direct/RDFS fields stay available. Legacy RDFS constructors are retained; static emitted-text comparison is separate from the deferred direct/RDFS output-equivalence tests. No dependency/root npm alias, Docker/Nginx, version/archive or default suggestion-catalog change is made.

## Synthetic walkthrough for later use

Import [administrative-equivalence.ttl](../../examples/ontologies/administrative-equivalence.ttl) with base `https://example.org/sodpub/administrative-equivalence` and explicitly choose equivalence mode. The associated [CSV](../../examples/datasets/administrative-equivalence.csv) contains exact identifiers `001` and `002`; preserve them as strings under the normal identifier/literal policies.

Review a `MunicipalOffice` row model. `officeLabel` obtains the `Agency` domain and string range from `officialName`; the declared class equivalence can establish that domain. `reportsTo` can use the explicitly typed `parentAgency` property's domain/range through property equivalence while retaining the chosen `reportsTo` predicate. A proof in the opposite direction is labeled as symmetry. Further named subclass steps can reach `Organization` without adding that type to output.

This is an authored implementation example, not a run, benchmark result, reference annotation or evidence of independent ontology-alignment performance. Actual source/graph/path/limit/legacy/import/API/browser/apply/export/recovery checks remain **23–30 November 2026** in the [delivery plan](../technical-delivery-2026-11-30.md).
