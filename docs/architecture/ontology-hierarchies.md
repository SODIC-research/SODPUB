# Named local RDFS hierarchies

Implemented in the Unreleased source after 1.145.0. Compilation is recorded separately from the deferred functional, browser and recovery checks in the [implementation note](../research/ontology-hierarchy-implementation-2026-10-23.md).

## Workflow

The separate [explicit source-bundle workflow](ontology-bundles.md) can now construct one reviewed derived context from selected original files, with complete original byte pins, separate blank-node scopes and statement-level source IDs. Ordinary individual imports described here do not merge other files implicitly; new bundle behavior remains unexercised.

The separate [named-equivalence mode](ontology-equivalence.md) additionally interprets explicit local named class/property equivalence with its own version/source identity and predicate/direction evidence. It is separately selected; the existing named-RDFS policy described here continues to exclude those axioms. New equivalence implementation remains unexercised.

The ontology import form offers **Direct declarations only** (the existing default) and **Use named local RDFS hierarchies**. Choose the mode before previewing a local Turtle file. The preview shows the selected interpretation, named hierarchy edges, effective property constraints, the property's own declarations and parent-property paths. Confirm and retain the exact source/mode before using its classes in a reviewed row model. Available classes from hierarchy-enabled imports carry an `RDFS` label.

The mode belongs to that retained import. Existing imports and reviews keep their direct interpretation. To use the same Turtle with hierarchies, create a separate explicitly confirmed import and review the desired model and dependent mappings again. The ten-property automatic column suggestion catalog is unchanged.

Unfinished file, base-IRI, mode and reviewer inputs participate in shared workbench editing/navigation guards. Import processing also participates in the shared busy state. Explicit discard clears only unfinished inputs. Saving notifies the parent workbench so workflow/package observations can refresh. Source/account changes cancel pending requests and clear the old input context.

## Positive named proofs

Policy `sodpub-named-rdfs-1` follows named `rdfs:subClassOf` and `rdfs:subPropertyOf` edges in one retained local source. Subclass membership is transitive. A selected class may therefore establish a required parent class without requiring the user to select redundant parent types. Multiple required domains/ranges apply together. These relationships follow [RDF Schema's class and property semantics](https://www.w3.org/TR/rdf-schema/) and the [RDFS entailment rules](https://www.w3.org/TR/rdf11-mt/#rdfs-interpretations).

For a property, the application collects domain/range requirements from the property and its named parent properties, deduplicating identical terms. These are effective applicability requirements for subjects/objects of the selected property. The report does not assert that additional `rdfs:domain` or `rdfs:range` schema triples have been entailed or materialized. Parent `owl:ObjectProperty`/`owl:DatatypeProperty` types are not inherited; relationships still require an explicit object-property declaration on the chosen property.

The result distinguishes `direct-match`, `hierarchy-match` and `unproven`. A missing proof is an application limitation, not a declaration of RDF inconsistency: RDFS domains/ranges entail types rather than acting as closed-world validation constraints. Bounded example paths accompany positive assessments; every relevant populated row/reference is checked, including conditional row types. Path examples are explanatory evidence rather than a complete derivation archive.

Cycles terminate through visited-node traversal and can establish named reachability; they are not reported as OWL equivalence axioms. Multiple paths use a deterministic shortest path. Anonymous/complex class edges are reported but cannot prove membership. A named property with a nonnamed parent, and its named descendants, cannot receive a positive applicability assessment. Datatype intersections, restrictions, disjointness, `owl:sameAs`, equivalent classes/properties, OWL consistency and external imports are outside this policy. Multiple distinct literal ranges remain unsupported.

## Integration and source boundaries

The selected policy is used by:

- imported literal-property comparison, checking, explicit application and retained-application revalidation;
- same-dataset primary relationships and explicit child/descendant links;
- child-resource link domain/range and child literal checks;
- cross-dataset primary/child sources and targets, including single-reference explanations and retained-review revalidation.

Source domain proofs use the source model's selected import; target range proofs use the target model's selected import. An enabled source does not enable inference for a direct-mode target. Neither another saved import nor a target graph contributes axioms to the chosen source ontology. Same-source child models require matching source bytes, normalized base and hierarchy policy.

The RDF exporter continues to emit only explicitly reviewed types and chosen property predicates. It does not add ancestor type or superproperty triples. Retained application/relationship assessments include the optional reasoning observation and example class paths. Existing lexical, presence, identity and reference policies remain separate.

## Bounds

The existing import bounds remain: 256 KiB UTF-8 Turtle, 10,000 parsed statements, 200 explicitly declared selectable classes, 200 properties and 20 retained imports per job. Hierarchy property endpoints additionally count toward the property inventory. Merely referenced classes are not offered as declared model classes.

Hierarchy mode also refuses sources exceeding:

| Bound | Limit |
|---|---|
| Nodes appearing in named class/property edges | 400 class nodes / 200 property nodes |
| Named edges | 1,000 of each kind, after deduplication |
| Shortest reachable hierarchy path | 32 links |
| Terms per inspected subject/predicate and effective domain/range set | 200 |
| Named IRI length | 2,000 JavaScript string characters |
| Serialized inspection | 1 MiB; incremental report checks bound construction |
| Retained import JSON, including original source | 2 MiB |
| Class proof examples | 12 per side/assessment |

Bounds refuse the complete import; they do not silently accept a partial graph. The UI displays at most 20 hierarchy edges of each kind and labels that display bound. The retained inspection contains the complete accepted named edge sets.

Existing model/history and endpoint byte limits still apply independently. An accepted ontology import does not guarantee that every large derived model or explanation fits those other limits; no dependent response or retained decision is silently truncated to bypass them.

## API and compatibility

The existing preview/import requests accept optional `hierarchyMode: "direct" | "named-rdfs"`. Omission and `direct` preserve the original import ID calculation and direct inspection shape. In hierarchy mode the import identifier hashes `[sourceSha256, normalizedBaseIRI, "sodpub-named-rdfs-1"]`; the retained record includes `hierarchyMode: "named-rdfs"`. Reads recompute the inspection using that recorded mode.

Optional `hierarchy`, effective/declared constraints, `inheritedFrom`, `ontologyReasoning` and `classProofs` describe the new interpretation. Old imports, packages, decisions and identifiers are not rewritten. Existing model/literal/reference method versions remain applicable to their original duties; the additional reasoning version and policy-bound import ID bind the hierarchy interpretation. Import save still marks the working ZIP stale and requires explicit package rebuilding.

## Example

Import [administrative-hierarchy.ttl](../../examples/ontologies/administrative-hierarchy.ttl) with base `https://example.org/sodpub/administrative-hierarchy` and hierarchy mode enabled. Use [administrative-hierarchy.csv](../../examples/datasets/administrative-hierarchy.csv), preserving `id` and `parentId` as exact strings so `001` and `002` remain intact.

Select `MunicipalOffice`, identifier `id` and a suitable HTTP(S) subject prefix. `officeName` inherits the `Agent` domain and `xsd:string` range from `displayName`; `MunicipalOffice → Authority → Agent` establishes its domain. `reportsTo` inherits the `Agent` domain and `Authority` range from `relatedAuthority`; `parentId` can resolve the first row to the second under the same model. The second empty reference remains optional unless an explicit required rule is chosen. A child of class `ContactPerson` can similarly establish the `Person` range for `hasContactPerson`.

These are synthetic implementation examples. They do not establish real-world semantic correctness or independent ontology-alignment performance.
