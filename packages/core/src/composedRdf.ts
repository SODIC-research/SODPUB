import { DataFactory, Parser, Writer, type Quad } from 'n3';
import { createHash } from 'node:crypto';
import { inspectCombinedRelationGraph, type CombinedRelationEdge } from './combinedRelationGraph.js';
import { COMPOSED_RDF_LIMITS as limits, composedRdfGraphIRI, isComposedRdfJobId, normalizeComposedRdfPolicy, normalizeComposedRdfJobs, type ComposedRdfComponent, type ComposedRdfReport } from './composedRdfContract.js';

type Input = Omit<ComposedRdfComponent, 'graphIRI'> & { turtle: string };
export class ComposedRdfBuildError extends Error {
  constructor(public code: 'budget' | 'invalid-component', message: string) { super(message); }
}
/** Compose already revalidated component graphs. Named graphs retain ownership; no target traversal or inference. */
export async function composeInstanceRdf(anchor: string, inputs: Input[], policyInput?: unknown, validationJobIds?: readonly string[]) {
  const ids = normalizeComposedRdfJobs(anchor, inputs.map(input => input.jobId)), policy = normalizeComposedRdfPolicy(policyInput);
  // The API supplies the complete selected/direct-target set observed under ordered locks.
  // Requiring every selected source's direct targets also closes every recursively reachable local job.
  // Never infer that evidence from resource IRIs: ontology IRIs and external resources are different scopes.
  if (policy.closedLocalTargets && (!Array.isArray(validationJobIds) || validationJobIds.length > limits.lockJobs
    || !validationJobIds.every(isComposedRdfJobId) || new Set(validationJobIds).size !== validationJobIds.length
    || !ids.every(id => validationJobIds.includes(id)))) throw new ComposedRdfBuildError('invalid-component', 'Complete local target scope is required for closed composition');
  const ordered = ids.map(id => inputs.find(input => input.jobId === id)!);
  if (ordered.some(input => !Number.isSafeInteger(input.subjects) || input.subjects < 1 || !Number.isSafeInteger(input.allSubjects)
    || input.allSubjects < input.subjects || !Number.isSafeInteger(input.triples) || input.triples < input.allSubjects)) throw new ComposedRdfBuildError('invalid-component', 'Component resource/statement counts are inconsistent');
  if (ordered.reduce((sum, input) => sum + Buffer.byteLength(input.turtle), 0) > limits.inputBytes
    || ordered.reduce((sum, input) => sum + input.triples, 0) > limits.statements) throw new ComposedRdfBuildError('budget', 'Composed graph exceeds its complete input budget');
  const quads: Quad[] = [], owners = new Map<string, Set<string>>(), edges: CombinedRelationEdge[] = [], objectTargets = new Set<string>();
  const components: ComposedRdfComponent[] = [];
  for (const input of ordered) {
    if (createHash('sha256').update(input.turtle).digest('hex') !== input.turtleSha256) throw new ComposedRdfBuildError('invalid-component', 'Component RDF checksum mismatch');
    const parsed = new Parser({ format: 'N-Triples' }).parse(input.turtle), graphIRI = composedRdfGraphIRI(input.jobId), graph = DataFactory.namedNode(graphIRI);
    if (parsed.length !== input.triples) throw new ComposedRdfBuildError('invalid-component', 'Component RDF count differs from its preview');
    const sourceSubjects = new Set<string>();
    for (const q of parsed) {
      if (q.graph.termType !== 'DefaultGraph' || q.subject.termType !== 'NamedNode' || q.predicate.termType !== 'NamedNode'
        || !['NamedNode', 'Literal'].includes(q.object.termType)) throw new ComposedRdfBuildError('invalid-component', 'Unsupported component RDF term');
      quads.push(DataFactory.quad(q.subject, q.predicate, q.object, graph)); sourceSubjects.add(q.subject.value);
      const set = owners.get(q.subject.value) ?? new Set<string>(); set.add(graphIRI); owners.set(q.subject.value, set);
      if (q.object.termType === 'NamedNode' && q.predicate.value !== 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type') {
        objectTargets.add(q.object.value);
        // Internal graph algorithm ordinals are projected as RDF statement positions, never CSV row numbers.
        edges.push({ sourceIRI: q.subject.value, targetIRI: q.object.value, propertyIRI: q.predicate.value, row: quads.length, columnIndices: [] });
      }
    }
    if (sourceSubjects.size !== input.allSubjects) throw new ComposedRdfBuildError('invalid-component', 'Component RDF subject count differs from its preview');
    components.push({ jobId: input.jobId, graphIRI, revision: input.revision, turtleSha256: input.turtleSha256,
      triples: input.triples, subjects: input.subjects, allSubjects: input.allSubjects });
  }
  const collisions = [...owners].filter(([, graphs]) => graphs.size > 1), external = [...objectTargets].filter(iri => !owners.has(iri)).sort();
  const graph = inspectCombinedRelationGraph(edges, [...owners.keys()]);
  const policyPassed = (!policy.acyclic || graph.cyclicGroups === 0) && (!policy.connected || graph.connectivity.groups === 1)
    && (!policy.closedLocalTargets || validationJobIds!.every(id => ids.includes(id)));
  const report: ComposedRdfReport = { graphs: components.length, statements: quads.length, subjects: owners.size, objectLinks: edges.length,
    externalTargets: external.length, externalTargetExamples: external.slice(0, limits.findings), collisions: collisions.length,
    collisionExamples: collisions.slice(0, limits.findings).map(([subjectIRI, graphs]) => ({ subjectIRI, graphIRIs: [...graphs].sort() })),
    topology: { cyclicGroups: graph.cyclicGroups, cyclicEntities: graph.cyclicEntities, cyclicReferences: graph.cyclicReferences,
      groups: graph.connectivity.groups, entities: graph.connectivity.entities, isolatedEntities: graph.connectivity.isolatedEntities,
      findings: graph.findings.map(f => ({ sourceIRI: f.sourceIRI, targetIRI: f.targetIRI, propertyIRI: f.propertyIRI,
        graphIRI: quads[f.row - 1].graph.value, statementOrdinal: f.row })) },
    policyPassed, exportable: policyPassed && collisions.length === 0 };
  const writer = new Writer({ format: 'N-Quads' }); writer.addQuads(quads);
  const nquads = await new Promise<string>((resolve, reject) => writer.end((error, value) => error ? reject(error) : resolve(value)));
  if (Buffer.byteLength(nquads) > limits.outputBytes) throw new ComposedRdfBuildError('budget', 'Composed RDF exceeds the output byte budget');
  return { nquads, components, policy, report };
}
