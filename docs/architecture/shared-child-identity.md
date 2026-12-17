# Shared child identity: core integration

Unreleased after finalized **1.145.0**. The identity-aware core covers child assessment, complete model contexts, local/separate-dataset relationships, original-row explanations and instance RDF generation. [Retained bindings](shared-child-bindings.md), [backend consumers](shared-child-consumers.md) and the [bilingual editor, drafts/templates and row explorers](shared-child-editor.md) are connected. **Functional/API/browser/RDF/recovery verification is deferred.** No shared-identity scenario or test was executed. Compilation does not establish functional or semantic correctness; see the [core implementation record](../research/shared-child-identity-implementation-2026-10-24.md).

## Identity and consistency

`SharedNestedResourceDefinition` extends a normal named child with an optional explicit policy:

```json
{
  "identity": {
    "schemaVersion": "sodpub-shared-child-identity-1",
    "columnIndices": [2],
    "literalConflict": "reject"
  }
}
```

This is a fragment of a core definition, not an importable frontend draft. Indices are zero-based and ordered. One to four distinct columns define the child's own lexical tuple; their number can differ from the primary row identifier and from ancestor identifiers. The policy is never inferred from repeated values. Omission retains the existing root-row identifier columns, including for an ordinary descendant of a shared parent. Primary rows themselves must remain uniquely identified.

Exact lexical keys preserve leading zeros. Values are not trimmed, converted to numbers, case-folded, split or interpreted as IRIs. Identity cells containing array-looking text are still one identifier. The existing identifier validator checks included candidate entities and all included occurrences; expected repeated occurrences are separate from invalid identities or unexpected encoded-IRI collisions.

Only rows satisfying the child's presence rule and every actual ancestor's rule participate. Every mapped literal cell for one shared entity must be identical across those included occurrences, including empty versus nonempty values. A conflict blocks the model and reports original row numbers and differing column positions. There is no first-value selection, filling of blanks or union of contradictory literal values. Required, lexical-unique and other literal constraints run on one representative per candidate entity; representatives cannot authorize a conflicting group.

For example, two primary rows can both describe a locality identified by `00123`. If their mapped locality label agrees, the core can represent one locality and two different parent-to-locality links. A different label in the second row is a conflict. This is an illustration of the intended source interpretation, not an executed fixture or validated example.

Sharing is confined to one explicit named child model in one dataset. Equal IRIs across primary, ancestor and sibling models are blocked. A shared parent's presence in another row does not create a parent occurrence in the current row. Existing limits of four child models and three child levels remain.

## Complete model context and references

`createSharedResourceContext` normalizes and checks all selected models in stable hierarchy order. It retains both views:

| View | Purpose |
|---|---|
| Included occurrences, with original CSV positions | Source references, presence, row findings and hierarchy links |
| One first included representative per distinct child entity | Target lookup, literal rules, entity counts and type/literal emission |

The complete context owns IRI collision checking across the primary and all children. Its call-local maps and sets are internal data, not a response or retained approval. `emittedRows` and `omittedRows` still describe source occurrences and sum to `originalRows`; new `emittedEntities` and `sharedOccurrences` express grouping separately. Identity lookup prefers an emitted representative over an excluded occurrence of the same key. A child is absent only when no included occurrence emits that key.

`inspectSharedNestedRelation` and `materializeSharedNestedRelations` use the selected target model's actual identifier arity. Explicit reference columns can therefore have a different tuple size from the primary identifier. Same-row mode reads the target identifier columns at that original occurrence without adding synthetic CSV columns. It requires an included target occurrence in that same row; an entity emitted elsewhere does not satisfy this positional selection. JSON-list encoding is still refused in same-row mode.

`inspectSharedCrossDatasetRelation` supports explicit primary/child endpoints in separate complete dataset contexts. The checked property and optional retained source/target reasoning contexts remain caller inputs, as in the existing core relationship checker. API ownership, authorization, revision locks, ontology provenance and snapshot identity are not supplied by a raw core call.

Scalar and [explicit JSON-array references](multivalued-references.md) use the same existing decoder. A reference is one exact target tuple, never a request to invent an entity. Invalid or duplicate items within a list invalidate that row. Repeating a valid assertion in different occurrences of one shared source is allowed.

For a shared source, `required` concerns each distinct source entity: at least one included occurrence must provide a reference. Unresolved or malformed references still block independently. `uniqueTargets` and target cardinality count distinct source entities per target, so repeating the same source-to-target assertion cannot inflate them. Empty/resolved/reference-list counts retain occurrence units. Same-model acyclicity uses the multiple-outgoing graph checker because different occurrences can supply different outgoing links. Findings, including cycle and coverage findings, map back to original source and target CSV rows exactly once.

`explainSharedResourceOccurrence`, `explainSharedNestedReference` and `explainSharedCrossDatasetReference` expose separate original-row presence, representative identity, occurrence counts, list-item selection and distinct-source reference use. They are bounded observations, not reviews or approval. Conflicting/invalid child models must first be understood through their full assessment; a complete resource context refuses them.

## Independent core RDF path

`createSharedInstanceRdf` uses the same generation implementation as `createInstanceRdf` through an explicit internal mode. The ordinary public function still uses the original definition normalizer and generator version **37**. API preparation now selects the shared entry point for own local/selected foreign child contexts and binds the actual generator method; see the [consumer guide](shared-child-consumers.md).

The separate `sodpub-shared-instance-rdf-1` result:

- Rechecks the complete local child context and materializes each child's type and consistent literals once per entity.
- Emits every distinct direct-parent-to-child pair, preserving different parents of a shared child. Descendant links use actual ancestor identifiers.
- Keeps all included child-source occurrences for references while resolving targets through their unique entity view.
- Independently decodes references and enforces required entities, self-reference, target usage/cardinality, coverage and cycle policies during generation. Ontology-backed property assessment and retained review authorization remain separate caller prerequisites.
- Blocks child overlap with primary, sibling and known foreign entities. Equal known IRIs claimed by distinct target job IDs are refused. Job IDs are caller-supplied labels; this is not independent proof of retained target provenance.
- Separates unique nested subjects, source occurrences, distinct hierarchy links, evaluated reference occurrences and actual RDF-set triples. The existing combined graph distinguishes reference occurrences from distinct relations.

Repeated RDF assertions are represented once by the RDF store. Bounds are checked before/after generation; excessive input produces an error rather than a partial graph. No file, retained export revision, approval or portal publication is created by this core function.

## Bounds

| Scope | Limit |
|---|---|
| Original source rows / candidate entities per model | 100,000 each |
| Current source columns | 20,000 |
| Child models / levels / literal assignments per child | 4 / 3 / 8 |
| Ordered identity components / component cell length | 4 / 4,096 UTF-16 units |
| Selected included identity/literal cells per identity plan | 64 Mi UTF-16 units |
| Encoded identity keys per plan or lookup | 16 Mi UTF-16 units |
| Conflict/identity findings | At most 20; counts remain complete |
| Identity-plan / child-assessment / relationship / row-explanation JSON | 128 KiB / 1 MiB / 512 KiB / 64 KiB |
| Local relationship selections | 8 |
| Occurrence references across local selections | 100,000 |
| Known foreign entity IRIs in the shared generator | 100,000 |
| Potential statements / final RDF triples / combined references | 100,000 each |
| Serialized RDF | 16 MiB |

Existing JSON-list budgets also apply. The complete hierarchy presence and literal safeguards remain required. These bounds do not establish a whole-installation disk, memory or retention quota.

## Application integration and verification

Backend review, local/cross-dataset consumers and normal/queued RDF preparation are connected in the [consumer increment](shared-child-consumers.md). The [workbench increment](shared-child-editor.md) connects bilingual controls, versioned templates, incomplete account-scoped drafts, explicit restoration, target-specific reference selection, row explorers and current shared source/target choices. Saved inputs never replace fresh individual review. The combined overview projects actual identifier columns while its counts remain model counts.

Functional/API/browser/RDF-equivalence/recovery verification remains deferred at the user's request. Automatic semantic identity inference, cross-model or cross-job entity merging, arbitrary blank-node graphs, deeper nesting and broader OWL constraints remain outside this increment.
