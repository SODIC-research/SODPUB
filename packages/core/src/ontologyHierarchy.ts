import type { NamedEquivalenceContext } from './ontologyEquivalence.js';
import type { NamedDisjointnessContext } from './ontologyDisjointness.js';
import type { OntologyBundleContext } from './ontologyBundleProtocol.js';
export const NAMED_RDFS_VERSION = 'sodpub-named-rdfs-1' as const;
export const NAMED_RDFS_LIMITS = { classNodes: 400, propertyNodes: 200, edges: 1000, distance: 32, proofs: 12, terms: 200, iriCharacters: 2000, reportBytes: 1024 * 1024 } as const;
export type NamedRdfsOnlyContext = { methodVersion: typeof NAMED_RDFS_VERSION; sourceSha256: string;
  classEdges: [string, string][]; propertyEdges: [string, string][]; unsupportedClassEdges: number; unsupportedPropertySubjects: string[];
  semantics: { scope: 'one-retained-local-source'; owlInference: false; externalImports: false; emittedTypes: 'reviewed-only' } };
export type NamedOntologyContext = (NamedRdfsOnlyContext | NamedEquivalenceContext | NamedDisjointnessContext) & { sourceBundle?: OntologyBundleContext };
/** Historical exported name retained for existing applicability and relationship callers. */
export type NamedRdfsContext = NamedOntologyContext;
export type OntologyHierarchyMode = 'direct' | 'named-rdfs' | 'named-equivalence' | 'named-disjointness';
export const ontologyHierarchyMode = (context?: NamedRdfsContext): OntologyHierarchyMode => !context ? 'direct' : 'disjointness' in context ? 'named-disjointness' : 'equivalences' in context ? 'named-equivalence' : 'named-rdfs';
export type ClassMembershipStatus = 'direct-match' | 'hierarchy-match' | 'unproven';
export type OntologyReasoningPair = { source?: NamedRdfsContext; target?: NamedRdfsContext };
export type OntologyProofStep = { fromIRI: string; toIRI: string; predicateIRI: string; rule: 'declared-edge' | 'equivalence-symmetry'; sourceImportIds?: string[] };
export type ClassMembershipProof = { declaredClassIRI: string; requiredClassIRI: string; path: string[]; steps?: OntologyProofStep[] };
type Term = { kind: string; value: string };
type Index = { parents: Map<string, string[]>; paths: Map<string, Map<string, string[]>>; proofs?: Map<string, OntologyProofStep> };
const cache = new WeakMap<NamedRdfsContext, { classes: Index; properties: Index }>();
function index(edges: [string, string][]): Index {
  const parents = new Map<string, string[]>();
  for (const [child, parent] of edges) parents.set(child, [...new Set([...(parents.get(child) ?? []), parent])].sort());
  return { parents, paths: new Map() };
}
function reachable(graph: Index, from: string) {
  if (graph.paths.has(from)) return graph.paths.get(from)!;
  const paths = new Map<string, string[]>([[from, [from]]]), pending = [from];
  for (let i = 0; i < pending.length; i++) {
    const node = pending[i], path = paths.get(node)!;
    for (const parent of graph.parents.get(node) ?? []) {
      if (paths.has(parent)) continue;
      if (path.length > NAMED_RDFS_LIMITS.distance) throw new Error('Named RDFS hierarchy exceeds 32 links');
      paths.set(parent, [...path, parent]); pending.push(parent);
    }
  }
  graph.paths.set(from, paths); return paths;
}
function indices(context: NamedRdfsContext) {
  let value = cache.get(context);
  if (value) return value;
  const graph = (kind: 'classes' | 'properties') => {
    const base = kind === 'classes' ? context.classEdges : context.propertyEdges;
    if (!('equivalences' in context) && !context.sourceBundle) return index(base);
    const proofs = new Map<string, OntologyProofStep>();
    const origins = new Map(context.sourceBundle?.origins.map(origin => [JSON.stringify([origin.subjectIRI, origin.predicateIRI, origin.objectIRI]), origin.sourceImportIds]) ?? []);
    const add = (fromIRI: string, toIRI: string, predicateIRI: string, rule: OntologyProofStep['rule']) => {
      const key = JSON.stringify([fromIRI, toIRI]), old = proofs.get(key);
      if (!old || old.rule === 'equivalence-symmetry' && rule === 'declared-edge') {
        const sourceImportIds = origins.get(JSON.stringify(rule === 'equivalence-symmetry' ? [toIRI, predicateIRI, fromIRI] : [fromIRI, predicateIRI, toIRI]));
        if (context.sourceBundle && !sourceImportIds?.length) throw new Error('Missing original bundle statement provenance');
        proofs.set(key, { fromIRI, toIRI, predicateIRI, rule, ...(sourceImportIds ? { sourceImportIds: [...sourceImportIds] } : {}) });
      }
    };
    const rdfs = 'http://www.w3.org/2000/01/rdf-schema#', owl = 'http://www.w3.org/2002/07/owl#';
    for (const [from, to] of base) add(from, to, rdfs + (kind === 'classes' ? 'subClassOf' : 'subPropertyOf'), 'declared-edge');
    for (const [from, to] of !('equivalences' in context) ? [] : kind === 'classes' ? context.equivalences.classAxioms : context.equivalences.propertyAxioms) {
      const predicate = owl + (kind === 'classes' ? 'equivalentClass' : 'equivalentProperty');
      add(from, to, predicate, 'declared-edge'); add(to, from, predicate, 'equivalence-symmetry');
    }
    return { ...index([...proofs.values()].map(step => [step.fromIRI, step.toIRI] as [string, string])), proofs };
  };
  if (!value) { value = { classes: graph('classes'), properties: graph('properties') }; cache.set(context, value); }
  return value;
}
function proofSteps(graph: Index, path: string[]) {
  if (!graph.proofs) return undefined;
  return path.slice(1).map((to, i) => {
    const step = graph.proofs!.get(JSON.stringify([path[i], to])); if (!step) throw new Error('Missing named ontology path provenance'); return { ...step };
  });
}
export function createNamedRdfsContext(sourceSha256: string, classEdges: [string, string][], propertyEdges: [string, string][], unsupportedClassEdges: number, unsupportedPropertySubjects: string[]): NamedRdfsOnlyContext {
  const canonical = (edges: [string, string][]) => [...new Map(edges.map(edge => [JSON.stringify(edge), edge])).values()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const context: NamedRdfsOnlyContext = { methodVersion: NAMED_RDFS_VERSION, sourceSha256, classEdges: canonical(classEdges), propertyEdges: canonical(propertyEdges),
    unsupportedClassEdges, unsupportedPropertySubjects: [...new Set(unsupportedPropertySubjects)].sort(),
    semantics: { scope: 'one-retained-local-source', owlInference: false, externalImports: false, emittedTypes: 'reviewed-only' } };
  for (const [edges, maximum] of [[context.classEdges, NAMED_RDFS_LIMITS.classNodes], [context.propertyEdges, NAMED_RDFS_LIMITS.propertyNodes]] as const) {
    const nodes = new Set(edges.flat());
    if (edges.length > NAMED_RDFS_LIMITS.edges || nodes.size > maximum) throw new Error('Named RDFS hierarchy exceeds node or edge limits');
    const graph = index(edges); for (const node of nodes) { reachable(graph, node); graph.paths.delete(node); }
  }
  return context;
}
export function namedPropertyAncestors(context: NamedRdfsContext, propertyIRI: string) {
  const graph = indices(context).properties;
  return [...reachable(graph, propertyIRI)].map(([iri, path]) => { const steps = proofSteps(graph, path); return { iri, path, ...(steps ? { steps } : {}) }; });
}
/** Positive named-class proofs only. Missing proof is unproven, not semantic contradiction. */
export function ontologyClassMembership(actual: string[], required: Term[], context?: NamedRdfsContext, includeProofs = true) {
  const proofs: ClassMembershipProof[] = [], missingClassIRIs: string[] = []; let inferred = false;
  for (const term of required) {
    if (term.kind !== 'NamedNode') continue;
    const explicit = actual.includes(term.value);
    const selected = explicit ? term.value : context ? [...actual].sort().find(iri => reachable(indices(context).classes, iri).has(term.value)) : undefined;
    if (selected === undefined) { missingClassIRIs.push(term.value); continue; }
    if (!explicit) inferred = true;
    if (context && includeProofs && proofs.length < NAMED_RDFS_LIMITS.proofs) {
      const graph = indices(context).classes, path = reachable(graph, selected).get(term.value)!, steps = proofSteps(graph, path);
      proofs.push({ declaredClassIRI: selected, requiredClassIRI: term.value, path, ...(steps ? { steps } : {}) });
    }
  }
  const status: ClassMembershipStatus = !required.length || required.some(term => term.kind !== 'NamedNode') || missingClassIRIs.length ? 'unproven' : inferred ? 'hierarchy-match' : 'direct-match';
  return { status, missingClassIRIs, proofs, inferred };
}
export function ontologyReasoningObservation(context?: NamedRdfsContext) {
  return context ? { methodVersion: context.methodVersion, sourceSha256: context.sourceSha256, classEdges: context.classEdges.length,
    propertyEdges: context.propertyEdges.length, unsupportedClassEdges: context.unsupportedClassEdges, semantics: context.semantics,
    ...('equivalences' in context ? { equivalences: { classAxioms: context.equivalences.classAxioms.length, propertyAxioms: context.equivalences.propertyAxioms.length,
      unsupportedClassAxioms: context.equivalences.unsupportedClassAxioms } } : {}),
    ...('disjointness' in context ? { disjointness: { classAxioms: context.disjointness.classAxioms.length, unsupportedClassDeclarations: context.disjointness.unsupportedClassDeclarations } } : {}),
    ...(context.sourceBundle ? { sourceBundle: context.sourceBundle.manifest } : {}) } : undefined;
}
