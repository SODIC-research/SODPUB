import { createHash } from 'node:crypto';
import { DataFactory, Parser, Writer } from 'n3';
import { inspectOntology } from './ontologyInspection.js';
import { namedPropertyAncestors, type OntologyHierarchyMode } from './ontologyHierarchy.js';
import { ONTOLOGY_BUNDLE_BASE, ONTOLOGY_BUNDLE_LIMITS as limits, ONTOLOGY_BUNDLE_VERSION, type OntologyBundleManifest, type OntologyNamedOrigin, type RetainedOntologySource } from './ontologyBundleProtocol.js';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const sha = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const modes: OntologyHierarchyMode[] = ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'];
export function composeOntologyBundle(input: RetainedOntologySource[], mode: OntologyHierarchyMode) {
  if (!modes.includes(mode) || !Array.isArray(input) || input.length < 2 || input.length > limits.sources) throw new Error('Choose two to four local sources and an explicit interpretation');
  if (input.some(item => !item || !sha(item.importId) || !sha(item.recordSha256) || Object.keys(item).some(key => !['importId', 'recordSha256', 'recordBase64'].includes(key))) || new Set(input.map(item => item.importId)).size !== input.length) throw new Error('Distinct original source pins required');
  const retainedSources = [...input].sort((a, b) => a.importId < b.importId ? -1 : a.importId > b.importId ? 1 : 0).map(item => ({ importId: item.importId, recordSha256: item.recordSha256, recordBase64: item.recordBase64 }));
  let totalBytes = 0, parsedStatements = 0, derivedBytes = 0;
  const sources: OntologyBundleManifest['sources'] = [], lines = new Set<string>(), named = new Map<string, OntologyNamedOrigin>(), originalIdentities = new Set<string>();
  const writer = new Writer({ format: 'N-Triples' });
  for (const [sourceIndex, source] of retainedSources.entries()) {
    if (typeof source.recordBase64 !== 'string' || source.recordBase64.length > 4 * Math.ceil(limits.sourceRecordBytes / 3)) throw new Error('Original ontology record exceeds byte limits');
    const bytes = Buffer.from(source.recordBase64, 'base64'); totalBytes += bytes.length;
    if (!bytes.length || bytes.length > limits.sourceRecordBytes || totalBytes > limits.totalSourceRecordBytes || bytes.toString('base64') !== source.recordBase64 || hash(bytes) !== source.recordSha256) throw new Error('Original ontology bytes or pin mismatch');
    const record = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
    if (!record || typeof record !== 'object' || record.schemaVersion !== undefined || typeof record.turtle !== 'string' || typeof record.baseIRI !== 'string'
      || record.hierarchyMode !== undefined && !modes.includes(record.hierarchyMode)) throw new Error('Only original single-source ontology imports can be bundled');
    const originalMode: OntologyHierarchyMode = record.hierarchyMode ?? 'direct';
    const originalBase = new URL(record.baseIRI);
    if (!['http:', 'https:'].includes(originalBase.protocol) || originalBase.username || originalBase.password || originalBase.hash || originalBase.href.length > 2000
      || !record.turtle.trim() || Buffer.byteLength(record.turtle) > limits.sourceTurtleBytes) throw new Error('Original source/base exceeds bundle bounds');
    const quads = new Parser({ format: 'text/turtle', baseIRI: originalBase.href, blankNodePrefix: 'bundleOriginal' }).parse(record.turtle);
    parsedStatements += quads.length;
    if (parsedStatements > limits.statements) throw new Error('Selected original sources exceed 10000 parsed statements');
    if (quads.some(q => [q.subject, q.predicate, q.object, ...(q.object.termType === 'Literal' ? [q.object.datatype] : [])].some(term => term.termType === 'NamedNode' && term.value.length > 2000))) throw new Error('Expanded bundle IRIs exceed 2000 characters');
    const original = inspectOntology(record.turtle, record.baseIRI, originalMode === 'direct' ? undefined : originalMode);
    const sourceIdentity = JSON.stringify([original.sourceSha256, original.baseIRI]);
    if (originalIdentities.has(sourceIdentity)) throw new Error('The same source bytes/base under different policies cannot count as separate bundle sources');
    originalIdentities.add(sourceIdentity);
    const originalId = hash(JSON.stringify([original.sourceSha256, original.baseIRI, ...(original.hierarchy ? [original.hierarchy.methodVersion] : [])]));
    if (originalId !== source.importId || record.importId !== undefined && record.importId !== originalId) throw new Error('Original ontology identity mismatch');
    const blankNodes = new Map<string, string>();
    const blank = (value: string) => {
      if (!blankNodes.has(value)) blankNodes.set(value, 's' + sourceIndex + 'b' + blankNodes.size);
      return DataFactory.blankNode(blankNodes.get(value)!);
    };
    for (const q of quads) {
      if (!['NamedNode', 'BlankNode'].includes(q.subject.termType) || q.predicate.termType !== 'NamedNode' || !['NamedNode', 'BlankNode', 'Literal'].includes(q.object.termType) || q.graph.termType !== 'DefaultGraph') throw new Error('Only ordinary single-graph RDF triples can be bundled');
      const subject = q.subject.termType === 'BlankNode' ? blank(q.subject.value) : q.subject;
      const object = q.object.termType === 'BlankNode' ? blank(q.object.value) : q.object;
      const line = writer.quadToString(subject, q.predicate, object);
      if (!lines.has(line)) {
        derivedBytes += Buffer.byteLength(line);
        if (derivedBytes > limits.derivedTurtleBytes) throw new Error('Complete derived Turtle exceeds 1 MiB');
        lines.add(line);
      }
      if (subject.termType === 'NamedNode' && object.termType === 'NamedNode') {
        const key = JSON.stringify([subject.value, q.predicate.value, object.value]);
        const origin = named.get(key) ?? { subjectIRI: subject.value, predicateIRI: q.predicate.value, objectIRI: object.value, sourceImportIds: [] };
        if (!origin.sourceImportIds.includes(source.importId)) origin.sourceImportIds.push(source.importId);
        named.set(key, origin);
      }
    }
    sources.push({ importId: source.importId, recordSha256: source.recordSha256, sourceSha256: original.sourceSha256, baseIRI: original.baseIRI,
      hierarchyMode: originalMode, sourceName: typeof record.sourceName === 'string' ? record.sourceName.slice(0, 200) : null, parsedStatements: quads.length, blankNodes: blankNodes.size });
  }
  const turtle = [...lines].sort().join('');
  if (Buffer.byteLength(turtle) > limits.derivedTurtleBytes) throw new Error('Complete derived Turtle exceeds 1 MiB');
  const origins = [...named.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, origin]) => origin);
  const inspection = inspectOntology(turtle, ONTOLOGY_BUNDLE_BASE, mode === 'direct' ? undefined : mode, limits.derivedTurtleBytes);
  const manifest: OntologyBundleManifest = { methodVersion: ONTOLOGY_BUNDLE_VERSION,
    sourceSetSha256: hash(JSON.stringify(sources.map(source => [source.importId, source.recordSha256]))), derivedSha256: inspection.sourceSha256,
    hierarchyMode: mode, policyVersion: inspection.hierarchy?.methodVersion ?? inspection.schemaVersion, parsedStatements,
    distinctStatements: lines.size, duplicateStatements: parsedStatements - lines.size, namedOriginsSha256: hash(JSON.stringify(origins)),
    blankNodePolicy: 'separate-per-original-source', externalImports: false, sources };
  const hierarchy = inspection.hierarchy ? { ...inspection.hierarchy, sourceBundle: { manifest, origins } } : undefined;
  const result = { ...inspection, bundle: manifest,
    ...(hierarchy ? { hierarchy, properties: inspection.properties.map(property => ({ ...property,
      inheritedFrom: namedPropertyAncestors(hierarchy, property.iri).filter(entry => entry.iri !== property.iri).map(entry => ({ propertyIRI: entry.iri, path: entry.path, ...(entry.steps ? { steps: entry.steps } : {}) })) })) } : {}) };
  if (Buffer.byteLength(JSON.stringify(result)) > limits.inspectionBytes) throw new Error('Complete bundle inspection/provenance exceeds 1 MiB');
  const importId = hash(JSON.stringify([ONTOLOGY_BUNDLE_VERSION, manifest.sourceSetSha256, inspection.baseIRI, manifest.policyVersion, inspection.sourceSha256]));
  return { importId, inspection: result, turtle, retainedSources };
}

/** Reconstruct from embedded original bytes, not from possibly changed/missing sibling imports or a trusted cached inspection. */
export function reconstructOntologyBundle(record: Record<string, unknown>) {
  if (record.schemaVersion !== ONTOLOGY_BUNDLE_VERSION || !Array.isArray(record.retainedSources)) throw new Error('Unsupported retained ontology bundle');
  const built = composeOntologyBundle(record.retainedSources as RetainedOntologySource[], record.hierarchyMode as OntologyHierarchyMode);
  if (record.importId !== built.importId || record.baseIRI !== built.inspection.baseIRI || record.turtle !== built.turtle
    || JSON.stringify(record.inspection) !== JSON.stringify(built.inspection)) throw new Error('Retained ontology bundle derivation or evidence mismatch');
  return built;
}
