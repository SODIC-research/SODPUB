import { createHash } from 'node:crypto';
import { INTEGER_BOUNDS } from './integerLiteral.js';
import { DataFactory, Parser, Store } from 'n3';
import { createNamedRdfsContext, namedPropertyAncestors, NAMED_RDFS_LIMITS, type OntologyHierarchyMode } from './ontologyHierarchy.js';
import { createNamedEquivalenceContext } from './ontologyEquivalence.js';
import { createNamedDisjointnessContext } from './ontologyDisjointness.js';

const iri = DataFactory.namedNode;
const rdf = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
const rdfs = 'http://www.w3.org/2000/01/rdf-schema#';
const owl = 'http://www.w3.org/2002/07/owl#';
const xsd = 'http://www.w3.org/2001/XMLSchema#';
const supportedRanges = new Set(['string', 'integer', 'decimal', 'boolean', 'date', 'dateTime', 'time', ...Object.keys(INTEGER_BOUNDS)].map(name => xsd + name));

/** Default single-file limit remains 256 KiB; bounded derived-source callers can admit prefix-expanded text up to 1 MiB. */
export function inspectOntology(turtle: string, baseIRI: string, hierarchyMode?: Exclude<OntologyHierarchyMode, 'direct'>, maximumBytes = 256 * 1024) {
  if (hierarchyMode !== undefined && hierarchyMode !== 'named-rdfs' && hierarchyMode !== 'named-equivalence' && hierarchyMode !== 'named-disjointness') throw new Error('Unsupported ontology hierarchy mode');
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 1 || maximumBytes > 1024 * 1024) throw new Error('Unsupported ontology source-byte bound');
  if (typeof turtle !== 'string' || Buffer.byteLength(turtle, 'utf8') > maximumBytes || !turtle.trim()) throw new Error('Turtle must contain between 1 and ' + maximumBytes + ' UTF-8 bytes');
  const base = new URL(baseIRI);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.hash) throw new Error('An absolute HTTP(S) base IRI without credentials or fragment is required');
  const quads = new Parser({ format: 'text/turtle', baseIRI: base.href, blankNodePrefix: 'ontology' }).parse(turtle);
  if (quads.length > 10000) throw new Error('Ontology exceeds 10000 statements');
  if (hierarchyMode && quads.some(q => [q.subject, q.predicate, q.object].some(term => term.termType === 'NamedNode' && term.value.length > NAMED_RDFS_LIMITS.iriCharacters))) throw new Error('Named RDFS IRIs exceed 2000 characters');
  const graph = new Store(quads);
  const sourceSha256 = createHash('sha256').update(turtle).digest('hex');
  const subclass = graph.getQuads(null, iri(rdfs + 'subClassOf'), null, null), subproperty = graph.getQuads(null, iri(rdfs + 'subPropertyOf'), null, null);
  const edges = (entries: typeof subclass): [string, string][] => entries.flatMap(q => q.subject.termType === 'NamedNode' && q.object.termType === 'NamedNode' ? [[q.subject.value, q.object.value] as [string, string]] : []);
  const equivalenceEnabled = hierarchyMode === 'named-equivalence' || hierarchyMode === 'named-disjointness';
  const equivalentClasses = equivalenceEnabled ? graph.getQuads(null, iri(owl + 'equivalentClass'), null, null) : [];
  const equivalentProperties = equivalenceEnabled ? graph.getQuads(null, iri(owl + 'equivalentProperty'), null, null) : [];
  const disjointClasses = hierarchyMode === 'named-disjointness' ? graph.getQuads(null, iri(owl + 'disjointWith'), null, null) : [];
  const unnamed = (entries: typeof subclass) => entries.filter(q => q.subject.termType !== 'NamedNode' || q.object.termType !== 'NamedNode');
  const unsupportedProperties = subproperty.filter(q => q.subject.termType === 'NamedNode' && q.object.termType !== 'NamedNode').map(q => q.subject.value);
  if (equivalenceEnabled) for (const q of unnamed(equivalentProperties)) {
    if (q.subject.termType === 'NamedNode') unsupportedProperties.push(q.subject.value);
    if (q.object.termType === 'NamedNode') unsupportedProperties.push(q.object.value);
  }
  const hierarchy = hierarchyMode === 'named-disjointness' ? createNamedDisjointnessContext(sourceSha256, edges(subclass), edges(subproperty), unnamed(subclass).length,
    unsupportedProperties, edges(equivalentClasses), edges(equivalentProperties), unnamed(equivalentClasses).length, edges(disjointClasses),
    unnamed(disjointClasses).length + graph.getQuads(null, iri(rdf + 'type'), iri(owl + 'AllDisjointClasses'), null).length + graph.getQuads(null, iri(owl + 'disjointUnionOf'), null, null).length)
    : hierarchyMode === 'named-equivalence' ? createNamedEquivalenceContext(sourceSha256, edges(subclass), edges(subproperty), unnamed(subclass).length,
    unsupportedProperties, edges(equivalentClasses), edges(equivalentProperties), unnamed(equivalentClasses).length)
    : hierarchyMode ? createNamedRdfsContext(sourceSha256, edges(subclass), edges(subproperty), unnamed(subclass).length, unsupportedProperties) : undefined;
  // Report-local labels: N3's generated blank-node IDs otherwise depend on earlier parses.
  // These labels are deterministic for identical source text, not RDF canonicalization.
  const blankNodes = new Map<string, string>();
  const reportValue = (term: { termType: string; value: string }) => {
    if (term.termType !== 'BlankNode') return term.value;
    if (!blankNodes.has(term.value)) blankNodes.set(term.value, '_:b' + blankNodes.size);
    return blankNodes.get(term.value)!;
  };
  const values = (subject: string, predicate: string) => {
    const entries = graph.getQuads(iri(subject), iri(predicate), null, null);
    if (hierarchy && entries.length > NAMED_RDFS_LIMITS.terms) throw new Error('Named RDFS declarations exceed 200 terms per subject and predicate');
    return entries.map(q => ({ kind: q.object.termType, value: reportValue(q.object), language: q.object.termType === 'Literal' ? q.object.language : '' }));
  };
  const typed = (types: string[]) => graph.getQuads(null, iri(rdf + 'type'), null, null)
    .filter(q => q.subject.termType === 'NamedNode' && q.object.termType === 'NamedNode' && types.includes(q.object.value)).map(q => q.subject.value);
  const properties = [...new Set([...typed([rdf + 'Property', owl + 'DatatypeProperty', owl + 'ObjectProperty', owl + 'AnnotationProperty']),
    ...[rdfs + 'domain', rdfs + 'range'].flatMap(predicate => graph.getQuads(null, iri(predicate), null, null)
      .filter(q => q.subject.termType === 'NamedNode').map(q => q.subject.value)), ...(hierarchy ? hierarchy.propertyEdges.flat() : []), ...edges(equivalentProperties).flat()])].sort();
  const classes = [...new Set(typed([rdfs + 'Class', owl + 'Class']))].sort();
  if (properties.length > 200 || classes.length > 200) throw new Error('At most 200 named classes and 200 properties are supported per import');
  if (hierarchy && 'disjointness' in hierarchy && new Set([...classes, ...hierarchy.classEdges.flat(), ...hierarchy.equivalences.classAxioms.flat(), ...hierarchy.disjointness.classAxioms.flat()]).size > NAMED_RDFS_LIMITS.classNodes) throw new Error('Named disjointness exceeds 400 combined declared and referenced class nodes');
  let reportBytes = 256 + Buffer.byteLength(base.href);
  const reserve = (value: unknown) => {
    if (hierarchy && (reportBytes += Buffer.byteLength(JSON.stringify(value))) > NAMED_RDFS_LIMITS.reportBytes) throw new Error('Named RDFS inspection exceeds 1 MiB');
  };
  reserve(hierarchy ?? null);
  const propertyReports = properties.map(property => {
    const types = values(property, rdf + 'type').filter(v => v.kind === 'NamedNode').map(v => v.value);
    const declaredDomains = values(property, rdfs + 'domain'), declaredRanges = values(property, rdfs + 'range');
    const ancestors = hierarchy ? namedPropertyAncestors(hierarchy, property) : [];
    let pathBytes = 0;
    for (const ancestor of ancestors) {
      pathBytes += Buffer.byteLength(JSON.stringify(ancestor));
      if (hierarchy && reportBytes + pathBytes > NAMED_RDFS_LIMITS.reportBytes) throw new Error('Named RDFS inspection exceeds 1 MiB');
    }
    const effective = (predicate: string) => {
      const terms = new Map<string, ReturnType<typeof values>[number]>();
      for (const ancestor of ancestors) for (const term of values(ancestor.iri, predicate)) {
        terms.set(JSON.stringify(term), term);
        if (terms.size > NAMED_RDFS_LIMITS.terms) throw new Error('Named RDFS effective constraints exceed 200 terms');
      }
      return [...terms.values()];
    };
    const domains = hierarchy ? effective(rdfs + 'domain') : declaredDomains, ranges = hierarchy ? effective(rdfs + 'range') : declaredRanges;
    const hierarchyBlocked = !!hierarchy && ancestors.some(ancestor => hierarchy.unsupportedPropertySubjects.includes(ancestor.iri));
    const reasons: string[] = [];
    if (types.includes(owl + 'ObjectProperty')) reasons.push('object-property-needs-entity-model');
    if (types.includes(owl + 'AnnotationProperty')) reasons.push('annotation-property');
    if (ranges.length !== 1 || ranges[0].kind !== 'NamedNode' || !supportedRanges.has(ranges[0].value)) reasons.push('unsupported-or-missing-literal-range');
    if (domains.some(d => d.kind !== 'NamedNode')) reasons.push('complex-domain');
    if (hierarchyBlocked) reasons.push('unassessed-property-hierarchy');
    const report = { iri: property, labels: values(property, rdfs + 'label'), types, domains, ranges,
      ...(hierarchy ? { declaredDomains, declaredRanges, hierarchyBlocked, inheritedFrom: ancestors.filter(entry => entry.iri !== property).map(entry => ({ propertyIRI: entry.iri, path: entry.path, ...(entry.steps ? { steps: entry.steps } : {}) })) } : {}),
      literalRangeSupported: reasons.length === 0, reasons,
      applicability: 'requires-row-subject-review' as const };
    reserve(report); return report;
  });
  const result = { schemaVersion: 'sodpub-ontology-inspection-1' as const, sourceSha256,
    baseIRI: base.href, bytes: Buffer.byteLength(turtle, 'utf8'), statements: graph.size,
    classes: classes.map(value => { const report = { iri: value, labels: values(value, rdfs + 'label'), superClasses: values(value, rdfs + 'subClassOf') }; reserve(report); return report; }),
    ...(hierarchy ? { hierarchy } : {}), properties: propertyReports, imports: graph.getQuads(null, iri(owl + 'imports'), null, null).map(q => reportValue(q.object)),
    importsResolved: false as const, assignmentsApplied: false as const };
  if (hierarchy && Buffer.byteLength(JSON.stringify(result)) > NAMED_RDFS_LIMITS.reportBytes) throw new Error('Named RDFS inspection exceeds 1 MiB');
  return result;
}
