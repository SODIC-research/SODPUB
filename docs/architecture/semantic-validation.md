# Executable RDF and SHACL validation

Implementation scope: the local SODPUB prototype. This is a scoped semantic validation component, not a complete DCAT-AP.de or CSVW validator.

This page describes the default core profile. A separate [official DCAT-AP.de 3.0 assessment](official-dcat-validation.md) now executes locked GovData shapes and vocabulary context through an additional CLI; it does not silently replace the pipeline's profile.

## Runtime and dependencies

`n3` 2.7.12 constructs, serializes and parses RDF terms. `rdf-validate-shacl` 0.6.5 executes the SHACL shapes. Versions are fixed in the core package and dependency lockfile. No network request, vocabulary dereferencing, SPARQL service or remote shape import is performed during validation. Unsupported or malformed inputs fail execution rather than receiving a positive conformance result.

The CSV pre-check and SHACL validation are distinct. Before review, `semanticValidation.status` is `not-run`, `conforms` is null and the compatibility boolean `shaclConformant` is false. After review, the metadata generators produce two RDF graphs. Each graph is parsed and validated independently. A valid DCAT file cannot supply missing statements to the DCAT-AP.de-oriented file. The combined result is conformant only when both engine results are conformant. CSV issues and SHACL findings retain their respective `source` values.

The HTML/PDF reports and the Expert workbench's Quality tab show the executed profile and conformance result. Findings include the affected artifact, focus node, property, message and source constraint. A successfully completed processing job may have a negative SHACL result: completion means evidence was produced, not that publication was approved. Syntax errors, missing profiles or validator failures instead fail processing.

## Profile sodpub-dcat-core-1

The source is `infra/shacl/dcat-dataset-shapes.ttl`. Its named shapes check:

| Target | Constraints |
|---|---|
| Expected dataset | IRI and explicit `dcat:Dataset` type |
| Title / description | At least one non-blank plain or language-tagged string |
| Publisher | At least one linked `foaf:Agent` with a non-blank name |
| Distribution | At least one linked IRI, described as `dcat:Distribution` |
| Distribution details | Download IRI and non-empty media type (IRI or string) |

The effective shapes also target the expected job-specific dataset IRI. An empty graph or a graph with the dataset's type missing therefore cannot pass merely because no class target matched. The profile does not check every national catalog requirement, license suitability, vocabulary membership, correctness of publisher attribution, availability of download links, domain meaning or CSV cell semantics. The default publisher label is a generated placeholder and is subject to steward review.

## Evidence and replay

| Artifact | Meaning |
|---|---|
| `validation/shacl-validation.json` | Engine/version, profile, input paths and base IRIs, exact input hashes, normalized findings, scope limits |
| `validation/shacl-shapes.ttl` | Effective shapes actually executed, including the expected dataset target |
| `validation/shacl-report.ttl` | Engine-produced findings linked through `sh:result` to one combined report, with artifact attribution |
| `validation/validation-result-after.json` | CSV findings plus separately identified SHACL findings and execution status |
| `validation/rdf-contract-validation.json` | Strict Turtle parsing and basic statement-presence checks for DCAT, DCAT-AP.de draft, PROV-O and SHACL report |

The shape source hash identifies the exact profile file bytes; the effective-shapes hash identifies the job-specific snapshot. Input hashes cover exact serialized metadata bytes. They support integrity checks and do not act as digital signatures. Relative download IRIs resolve against the documented artifact base URI; the generated default is `../improved/dataset_improved.csv` from the metadata directory.

After building, replay without modifying the package:

```bash
npm run validate:rdf -- /path/to/sodpub-output
```

This verifies the recorded engine version and metadata/shape hashes, then runs the packaged shapes again. Exit status: 0 = profile satisfied; 1 = executed and violations found; 2 = input, hash, version or execution error. Older packages without real SHACL evidence require regeneration. When publication metadata is materialized through the API, the shared RDF serializer, SHACL snapshot and validation reports are refreshed. The package is marked stale for checksum/ZIP refresh; downstream publication gates still require reevaluation. Quality scores retain their original pipeline snapshot.

## Complete change provenance

`provenance/prov-o.ttl` exports every actual applied change, without the previous 100-change limit. Rejected and no-op decisions remain in the review ledger and do not become applied-change entities. Each change links to the run and a source-value entity. Its JSON suggestion ID, zero-based column/row indexes, source column label, original/final values, rationale and confidence are represented as RDF terms. Header changes have target kind `header` and no row index. Composed rules are linked as `prov:Plan` resources and retain order through `sodpub:ruleSequence` / `rdf:Seq`.

`sodpub:` terms belong to the prototype's own vocabulary, not the PROV-O standard. RDF records the available software agent; it does not invent an authenticated human identity or assert domain correctness. HTML/PDF previews remain limited and explicitly point to the complete machine-readable evidence.

## Verification and sources

Regression tests exercise more than 100 changes, Unicode/multiline/control-character literals, malformed IRIs, missing/blank/wrong-type fields, disconnected distributions, empty graphs, alternative prefixes, misleading comments, failed imports, hash mismatch and a complete pipeline with negative findings. Browser/API tests exercise displayed findings and revalidation after metadata materialization.

Primary references: [W3C SHACL](https://www.w3.org/TR/shacl/), [N3.js](https://github.com/rdfjs/N3.js), [rdf-validate-shacl](https://github.com/zazuko/rdf-validate-shacl). These document the standards and libraries; passing this project's tests is not a certification of full standards coverage.
