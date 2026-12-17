# Explicit languages for ontology text values

Unreleased source implementation, **12 November 2026**. Imported ontology literal mappings can now assign a fixed language to text values on primary and child entities, including shared children. Functional/API/RDF/browser/replay acceptance remains deferred to the 23–30 November verification window; compilation is separate from acceptance.

RDF language-tagged text uses `rdf:langString` and a nonempty language tag. It differs from an ordinary `xsd:string`. It is also a permitted literal representation under the general `rdfs:Literal` range. CSVW represents this using a string primitive and a separate `lang` annotation. See [RDF literals](https://www.w3.org/TR/rdf11-concepts/#section-Graph-Literal), [RDFS literal classes](https://www.w3.org/TR/rdf-schema/#ch_literal), [CSVW lang](https://www.w3.org/TR/tabular-metadata/#inherited-properties) and [CSVW datatype interpretation](https://www.w3.org/TR/csv2rdf/).

## Choose and review the language

Import the local ontology and review the primary row/entity model through the existing workflow. Select a text property whose effective range is exactly `rdf:langString`, or explicitly choose language-tagged text for a property with general `rdfs:Literal` range. In the literal mapping editor, choose or enter the fixed language, such as `de`, `en` or `de-DE`. Review a new full-column assessment and explicitly confirm its decision. Each child literal assignment has the same language input and uses its normal child-model preview/review.

The language applies to every nonempty value of that assignment. Separate columns can therefore represent different language versions of one property. Empty values retain the existing omission/required-value rules. Values are not translated, trimmed, normalized or numerically rewritten. This does not detect a different language for each row or infer a language from a column name, interface language or dataset metadata language.

The tag policy reuses the existing Intl-supported language/script/region/variant subset, limited to 63 characters. Tags are canonicalized and stored in lowercase, for example `de-DE` becomes `de-de`. Extensions, private-use tags and the standalone CSVW `und` marker are outside this fixed-language policy. This is an application subset, not a claim to accept every BCP47 tag.

A declared `rdf:langString` range without a chosen language remains unapproved. For general `rdfs:Literal`, only the explicitly selected language-text representation is added; without a language, the previous unassessed behavior remains. The report keeps the declared range and separately identifies the selected RDF literal datatype. A language qualifier on a different concrete datatype produces a range-mismatch finding rather than silently changing that datatype. Complex/ambiguous ranges, unsupported property hierarchies, entity/annotation properties, domain/class conflicts and existing literal constraints retain their ordinary blocking or unassessed behavior. The new range capability does not establish domain correctness or full OWL consistency.

## Persist and reproduce the interpretation

Primary check/comparison/name-shortlist/review requests carry an optional `language` field. Fresh assessment revisions bind that normalized language together with the property, positional column, value policy and current source context. Active/rejected/removed review records preserve the qualifier and its assessment; changing the input clears frontend preview/confirmation. Removal requires restoring the currently retained language/value policy first.

Accepted primary assignments write CSVW `datatype: "string"` plus `lang`; no `rdf:langString` alias is placed in the CSVW datatype field. Application validation checks the retained review and matching CSVW language before RDF generation. A fresh unqualified primitive assignment clears its previous column language; explicit removal clears the language owned by the removed assignment. Child language qualifiers belong to their reviewed child definitions and RDF representation, without rewriting the generic source-column CSVW semantics for those separate child entities.

The primary, nested and shared-child emitters create actual language-tagged RDF literals. The owned Node computation validates the selected language-aware output version. Primary/child export summaries retain the selected RDF datatype and language separately from the primary CSV primitive; the frontend displays both. Model overview, retained review history, editable checkpoints and generic modeling-template transfers carry the qualifier; template adoption still requires current-target assessment and review. Existing replay paths consume the same complete retained application/child definitions. No source rows, actor decisions or old approvals are rewritten to infer a language.

Language assessments identify `sodpub-literal-language-1` and applicability method `sodpub-ontology-applicability-14`. Qualified ordinary RDF uses `sodpub-instance-rdf-38`; qualified shared-identity RDF uses `sodpub-shared-instance-rdf-2`. Unqualified export keeps the existing version/output path. Child identity/presence methods remain separate; each language-aware literal assessment identifies its own language scope.

## Retained ontology and operational scope

The original `inspectOntology` implementation and exact bundle-reconstruction comparison remain unchanged. Their retained inspection bytes are not regenerated under a new implicit range-capability interpretation. Language support is added in model assessment and transient editor/name-shortlist presentation. Existing immutable source IDs, original record bytes and bundle derivation pins remain separate from new model decisions.

The existing endpoints, role requirements, metadata locks, input/report/graph limits, explicit confirmation and publication gates remain. No vocabulary fetch, translation service, new dependency or publication action is introduced by selecting a language. Build/type and scoped raw-source/output observations do not establish actual RDF, SHACL, replay, browser, recovery or portal acceptance.
