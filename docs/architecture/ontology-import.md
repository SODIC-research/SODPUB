# Local ontology import and inspection

Unreleased extension: imports can explicitly select [named local RDFS hierarchies](ontology-hierarchies.md). The direct-only descriptions and original verification below describe the default baseline. The new mode has its own source/policy identifier, bounds, effective constraints and deferred tests; it does not rewrite old imports.

Implemented in the working tree after the immutable 1.144.2 source archive. This is the first part of broader ontology modeling, not a replacement for the ten-property column mapper.

## Workbench workflow

1. Finish the CSV review, then open **Inspect additional ontologies** in the Steward workbench or Expert metadata tab.
2. Select a local UTF-8 Turtle file. Try [the synthetic records vocabulary](../../examples/ontologies/records.ttl) with base IRI `https://example.org/sodpub/records`.
3. Enter an absolute HTTP(S) base IRI for relative IRIs, choose direct declarations or the explicit named local RDFS mode, and request the preview. This address is not fetched.
4. Inspect named classes, property labels, declared domains and ranges. Object properties need an entity model. A recognized literal datatype does not establish that a property applies to a CSV row.
5. Enter a reviewer name, explicitly confirm the preview and save the source. Refresh the evidence ZIP to include it. Reopening the panel lists retained imports.

No column assignment, CSV value, CSVW file, metadata approval or signoff is changed. Existing source imports survive a page reload; a file selected but not saved must be selected again. Source selection and reviewer names are local workflow inputs, not independent authentication or proof of ontology ownership.

## Inspection scope

The parser uses N3 in Turtle mode. Bounds are 256 KiB UTF-8 source, 10,000 parsed statements, 200 named classes and 200 properties per import, and 20 imports per job. Duplicate RDF statements are deduplicated in the inspection graph. Explicit `rdfs:Class`/`owl:Class` declarations identify named classes; explicit RDF/OWL property types or `rdfs:domain`/`rdfs:range` declarations identify properties. Inferred and merely referenced classes are not enumerated as declared classes.

The report retains labels and their language tags, property types, domains, ranges and named class superclass declarations. Simple literal recognition is limited to exactly one named range among `xsd:string`, `xsd:integer`, `xsd:decimal`, `xsd:boolean`, `xsd:date`, `xsd:dateTime` and `xsd:time`, without object/annotation property typing or anonymous domains. This is an inspection hint, not a datatype validation or applicability decision. Multiple domains are retained together: RDFS domain declarations apply conjunctively, as described in the [W3C RDFS specification](https://www.w3.org/TR/rdf12-schema/).

The default mode does not traverse hierarchies; the optional [named-RDFS policy](ontology-hierarchies.md) adds bounded named class/property paths. Neither mode provides OWL inference, restriction evaluation, external import retrieval, full instance validation or automatic alignment. Blank-node report labels are stable for identical source text only; they are not RDF canonical identifiers. The full original Turtle remains available in the saved evidence for definitions beyond the preview's scope.

## API and retained evidence

All three endpoints require data-steward or admin access when authentication is enabled, and return `Cache-Control: no-store`:

| Endpoint | Behavior |
|---|---|
| `GET /api/jobs/:jobId/ontologies` | List retained sources and recomputed inspections; corrupt sources remain visible as unavailable. |
| `POST /api/jobs/:jobId/ontologies/preview` | Parse `turtle` and `baseIRI`, returning an inspection and `importId`; no writes or network requests. |
| `POST /api/jobs/:jobId/ontologies/import` | Require the same source/base, exact `importId`, `sourceName`, `actor` and `confirmed: true`; save evidence under the job's metadata lock. |

Preview/import require a completed CSV review. The default import identifier hashes the source SHA-256 and normalized base IRI, preventing confirmation of a different relative-IRI interpretation. The optional `hierarchyMode: "named-rdfs"` additionally binds `sodpub-named-rdfs-1` to the identifier and saves the selected mode. Source SHA-256 covers the exact UTF-8 text rather than a normalized RDF graph. Files are atomically retained at `metadata/ontology-imports/<importId>.json`, including original Turtle, inspection, base IRI, source name, actor and timestamp. Identical repeated imports preserve the original record. Sources with a different base, different bytes or nondefault policy have separate identifiers. Directory escapes and linked record files are rejected. Imports mark the ZIP stale and are recorded as `ontology.imported` audit events; reading history never saves or applies a source.

Restricted integer ranges (`positiveInteger`, `nonNegativeInteger`, signed/unsigned fixed-width types and their negative counterparts) are now recognized as literal candidates. Their [bounded applicability check](integer-literals.md) evaluates exact values without changing cells.

## Next modeling increment

The [reviewed row subject model](row-subject-model.md) defines one subject per row using a unique identifier column or ordered composite key, IRI prefix and imported class. A [bounded property check](ontology-property-check.md) inspects direct domains and literal values; [explicit property reviews](imported-property-review.md) apply, reject or remove imported properties in CSVW with retained decisions. A separate [instance RDF export](instance-rdf-export.md) serializes these subjects and imported literal assignments, plus accepted [same-model relationships](row-relations.md) for single-column and composite identifiers. [Separate target models/classes](target-row-relations.md) support bounded checks, explicit decisions with retained source/target evidence and local RDF links. Changed targets block current exports; nested resources remain open. The curated automatic suggestion catalog remains unchanged. A separate [explained imported-property shortlist](imported-property-ranking.md) now compares current header names with retained labels/local names and assesses its first ten matches through the existing checker, with tests deferred.

## Local verification

Core tests cover relative IRIs, labels, conjunctive domains, unsupported definitions, deterministic inspection and input limits. API service fixtures cover confirmation binding, duplicate/concurrent imports, damaged sources, path confinement, import bounds and unchanged CSVW. The browser fixture exercises real preview/save/history endpoints, role checks, required confirmation, reload persistence and unchanged semantic-mapping state. These are technical fixtures, not independent ontology alignment evaluation.
