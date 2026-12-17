import { createHash } from 'node:crypto';
import { Parser, Store, DataFactory } from 'n3';
import type { Term } from '@rdfjs/types';
import { INSTANCE_SHACL_VERSION, INSTANCE_SHACL_LIMITS as limits } from './instanceShaclProtocol.js';
const sh = 'http://www.w3.org/ns/shacl#', rdf = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#', xsd = 'http://www.w3.org/2001/XMLSchema#';
const cardinalities = ['minCount', 'maxCount', 'minLength', 'maxLength', 'qualifiedMinCount', 'qualifiedMaxCount'];
const booleans = ['deactivated', 'closed', 'uniqueLang', 'qualifiedValueShapesDisjoint'];
const named = ['class', 'datatype', 'nodeKind', 'severity', 'targetClass', 'targetSubjectsOf', 'targetObjectsOf', 'equals', 'disjoint', 'lessThan', 'lessThanOrEquals', 'group'];
const refs = ['node', 'property', 'not', 'qualifiedValueShape'];
const lists = ['and', 'or', 'xone', 'in', 'languageIn', 'ignoredProperties'];
const bounds = ['minInclusive', 'maxInclusive', 'minExclusive', 'maxExclusive'];
const strings = ['pattern', 'flags', 'message', 'name', 'description'];
const pathOps = ['inversePath', 'alternativePath', 'zeroOrMorePath', 'oneOrMorePath', 'zeroOrOnePath'];
const allowed = new Set([...cardinalities, ...booleans, ...named, ...refs, ...lists, ...bounds, ...strings, ...pathOps, 'path', 'targetNode', 'hasValue', 'order', 'defaultValue']);
const leafConstraints = new Set([...cardinalities, 'class', 'datatype', 'nodeKind', 'closed', 'uniqueLang', 'pattern', 'equals', 'disjoint', 'lessThan', 'lessThanOrEquals', ...bounds, 'in', 'languageIn', 'hasValue']);
const annotations = new Set([rdf + 'type', rdf + 'first', rdf + 'rest', ...['label', 'comment', 'subClassOf'].map(name => 'http://www.w3.org/2000/01/rdf-schema#' + name),
  ...['title', 'description', 'creator', 'license'].map(name => 'http://purl.org/dc/terms/' + name), 'http://www.w3.org/2004/02/skos/core#prefLabel', 'http://www.w3.org/2004/02/skos/core#definition']);
export function inspectInstanceShaclProfile(turtle: string, baseIRI: string) {
  if (typeof turtle !== 'string' || !turtle.trim() || Buffer.byteLength(turtle) > limits.shapesBytes) throw new Error('SHACL source exceeds 128 KiB or is empty');
  if (Buffer.from(turtle, 'utf8').toString('utf8') !== turtle) throw new Error('SHACL source must preserve valid UTF-8 text without replacement');
  const base = new URL(baseIRI);
  if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password || base.hash || base.href.length > limits.iriUnits) throw new Error('Invalid SHACL source base');
  const quads = new Parser({ format: 'text/turtle', baseIRI: base.href, blankNodePrefix: 'instanceShapes' }).parse(turtle);
  if (quads.length > limits.shapeQuads) throw new Error('SHACL source exceeds 4000 statements');
  const graph = new Store(quads), node = DataFactory.namedNode, key = (term: { termType: string; value: string }) => term.termType + ':' + term.value;
  const objects = (subject: Term, predicate: string) => graph.getQuads(subject as any, node(predicate), null, null).map(q => q.object);
  const ref = (value: Term) => value.termType === 'NamedNode' || value.termType === 'BlankNode';
  const readList = (head: Term): Term[] => {
    const seen = new Set<string>(), values: Term[] = []; let current = head;
    while (!(current.termType === 'NamedNode' && current.value === rdf + 'nil')) {
      if (current.termType !== 'BlankNode' || seen.has(key(current)) || values.length >= 128) throw new Error('Malformed, cyclic or oversized SHACL list');
      seen.add(key(current)); const first = objects(current, rdf + 'first'), rest = objects(current, rdf + 'rest');
      if (first.length !== 1 || rest.length !== 1) throw new Error('SHACL list requires exactly one first/rest');
      values.push(first[0]); current = rest[0];
    }
    return values;
  };
  const pathHeights = new Map<string, number>(), pathVisiting = new Set<string>();
  const path = (term: Term): number => {
    if (term.termType === 'NamedNode') return 0;
    if (term.termType !== 'BlankNode' || pathVisiting.has(key(term)) || pathVisiting.size > 16) throw new Error('Invalid, recursive or deeply nested SHACL property path');
    if (pathHeights.has(key(term))) return pathHeights.get(key(term))!;
    pathVisiting.add(key(term)); let parts: Term[];
    if (objects(term, rdf + 'first').length) { parts = readList(term); if (parts.length < 2) throw new Error('Sequence path needs two members'); }
    else {
      const operations = pathOps.flatMap(op => objects(term, sh + op).map(value => ({ op, value })));
      if (operations.length !== 1) throw new Error('A SHACL path must have one supported operator');
      parts = operations[0].op === 'alternativePath' ? readList(operations[0].value) : [operations[0].value];
      if (operations[0].op === 'alternativePath' && parts.length < 2) throw new Error('Alternative path needs two members');
    }
    let height = 0; for (const part of parts) height = Math.max(height, 1 + path(part));
    pathVisiting.delete(key(term)); if (height > 16) throw new Error('Property path exceeds 16 levels');
    pathHeights.set(key(term), height); return height;
  };
  const dependencies = new Map<string, string[]>(), shapeNodes = new Set<string>(); let constraints = 0, targets = 0;
  for (const q of graph) {
    if (q.graph.termType !== 'DefaultGraph' || !ref(q.subject) || q.predicate.termType !== 'NamedNode' || !ref(q.object) && q.object.termType !== 'Literal') throw new Error('Only ordinary RDF triples are supported');
    if ([q.subject, q.predicate, q.object, ...(q.object.termType === 'Literal' ? [q.object.datatype] : [])].some(term => term.termType === 'NamedNode' && term.value.length > limits.iriUnits)) throw new Error('SHACL IRIs exceed 2000 characters');
    if (q.subject.termType === 'NamedNode' && q.subject.value.startsWith(sh)) throw new Error('Profiles cannot redefine SHACL vocabulary');
    if (q.predicate.value === 'http://www.w3.org/2002/07/owl#imports') throw new Error('SHACL imports are not loaded; provide a complete local profile');
    if (q.predicate.value === rdf + 'type' && q.object.termType === 'NamedNode' && q.object.value.startsWith(sh)) {
      if (![sh + 'NodeShape', sh + 'PropertyShape'].includes(q.object.value)) throw new Error('Custom SHACL components, targets and extensions are unsupported');
      shapeNodes.add(key(q.subject));
    }
    if (!q.predicate.value.startsWith(sh)) { if (!annotations.has(q.predicate.value)) throw new Error('Unsupported non-core profile predicate'); continue; }
    const predicate = q.predicate.value.slice(sh.length), value = q.object;
    if (!allowed.has(predicate)) throw new Error('Unsupported SHACL predicate: ' + predicate);
    if (leafConstraints.has(predicate)) constraints++;
    if (['targetClass', 'targetNode', 'targetSubjectsOf', 'targetObjectsOf'].includes(predicate)) targets++;
    if (!pathOps.includes(predicate)) shapeNodes.add(key(q.subject));
    if (cardinalities.includes(predicate) && !(value.termType === 'Literal' && value.datatype.value === xsd + 'integer' && /^\+?\d+$/.test(value.value) && BigInt(value.value) <= BigInt(Number.MAX_SAFE_INTEGER))) throw new Error('SHACL cardinality/length parameters require safe nonnegative integers');
    if (booleans.includes(predicate) && !(value.termType === 'Literal' && value.datatype.value === xsd + 'boolean' && ['true', 'false', '1', '0'].includes(value.value))) throw new Error('Invalid SHACL boolean');
    if (named.includes(predicate) && value.termType !== 'NamedNode') throw new Error('SHACL named parameter requires an IRI');
    if (predicate === 'nodeKind' && !['IRI', 'BlankNode', 'Literal', 'BlankNodeOrIRI', 'BlankNodeOrLiteral', 'IRIOrLiteral'].some(name => value.value === sh + name)) throw new Error('Invalid SHACL node kind');
    if (predicate === 'severity' && !['Violation', 'Warning', 'Info'].some(name => value.value === sh + name)) throw new Error('Unsupported SHACL severity');
    if (strings.includes(predicate) && (value.termType !== 'Literal' || value.value.length > 4000 || ![xsd + 'string', rdf + 'langString'].includes(value.datatype.value))) throw new Error('Invalid or oversized SHACL text parameter');
    if (['pattern', 'flags'].includes(predicate) && (value.termType !== 'Literal' || value.datatype.value !== xsd + 'string')) throw new Error('Pattern and flags require plain strings');
    if ((bounds.includes(predicate) || predicate === 'order') && !(value.termType === 'Literal' && [xsd + 'integer', xsd + 'decimal'].includes(value.datatype.value) && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.value))) throw new Error('This profile supports integer/decimal numeric parameters only');
    if (predicate === 'path') { if (objects(q.subject, sh + 'path').length !== 1) throw new Error('Property shapes need exactly one path'); path(value); }
    const links: Term[] = [];
    if (refs.includes(predicate)) { if (!ref(value)) throw new Error('Shape reference must be an RDF resource'); links.push(value); }
    if (lists.includes(predicate)) {
      const values = readList(value);
      if (['and', 'or', 'xone'].includes(predicate)) { if (!values.length || values.some(v => !ref(v))) throw new Error('Logical shape lists require resource members'); links.push(...values); }
      if (predicate === 'ignoredProperties' && values.some(v => v.termType !== 'NamedNode')) throw new Error('Ignored properties require IRIs');
      if (predicate === 'languageIn' && values.some(v => v.termType !== 'Literal' || v.datatype.value !== xsd + 'string')) throw new Error('Language lists require string literals');
    }
    if (links.length) dependencies.set(key(q.subject), [...(dependencies.get(key(q.subject)) ?? []), ...links.map(key)]);
    if (predicate === 'property' && objects(value, sh + 'path').length !== 1) throw new Error('Referenced property shapes need exactly one path');
  }
  if (!constraints || !shapeNodes.size || shapeNodes.size > limits.shapes) throw new Error('Profile requires supported constraints and at most 128 shapes');
  const heights = new Map<string, number>(), visiting = new Set<string>();
  const visit = (current: string): number => {
    if (visiting.has(current) || visiting.size > 16) throw new Error('Recursive or deeply nested shapes are not supported');
    if (heights.has(current)) return heights.get(current)!;
    visiting.add(current); let height = 0;
    for (const target of dependencies.get(current) ?? []) height = Math.max(height, 1 + visit(target));
    visiting.delete(current); if (height > 16) throw new Error('Shape nesting exceeds 16 links');
    heights.set(current, height); return height;
  };
  for (const current of dependencies.keys()) visit(current);
  const sourceSha256 = createHash('sha256').update(turtle).digest('hex');
  const profileId = createHash('sha256').update(JSON.stringify([INSTANCE_SHACL_VERSION, sourceSha256, base.href])).digest('hex');
  return { schemaVersion: INSTANCE_SHACL_VERSION, profileId, sourceSha256, baseIRI: base.href, bytes: Buffer.byteLength(turtle), statements: graph.size, shapeNodes: shapeNodes.size, constraints, explicitTargets: targets,
    scope: 'bounded-local-core-profile-no-imports-sparql-js-recursive-shapes' as const };
}
