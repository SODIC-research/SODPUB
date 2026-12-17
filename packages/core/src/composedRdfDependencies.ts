import { COMPOSED_RDF_LIMITS, isComposedRdfJobId } from './composedRdfContract.js';
import { workbenchDraftJson } from './workbenchDrafts.js';

export const COMPOSED_RDF_DEPENDENCIES_VERSION = 'sodpub-composed-rdf-dependencies-1';
export const COMPOSED_RDF_DEPENDENCIES_LIMITS = { jobs: 36, seeds: COMPOSED_RDF_LIMITS.datasets, edges: 36 * 36, relationsPerJob: 200, responseBytes: 256 * 1024, queryBytes: 1024 } as const;
export const COMPOSED_RDF_DEPENDENCY_STATES = ['readable', 'source-unavailable', 'csv-review-required', 'history-unavailable'] as const;
export type ComposedRdfDependencyNode = { jobId: string; depth: number; status: typeof COMPOSED_RDF_DEPENDENCY_STATES[number]; historyRevision: string | null; relations: number };
export type ComposedRdfDependencyEdge = { sourceJobId: string; targetJobId: string; relations: number; childSourceRelations: number; childTargetRelations: number };
export type ComposedRdfDependencies = {
  schemaVersion: typeof COMPOSED_RDF_DEPENDENCIES_VERSION; jobId: string; seedJobIds: string[]; observedAt: string; revision: string;
  nodes: ComposedRdfDependencyNode[]; edges: ComposedRdfDependencyEdge[];
  closureJobIds: string[]; additionalJobIds: string[]; unavailableJobIds: string[]; cyclicJobIds: string[];
  summary: { complete: boolean; withinCompositionLimit: boolean; canApply: boolean; closedSelection: boolean };
  limitations: { scope: 'active-reviewed-local-job-targets'; modelReadiness: 'not-assessed'; selection: 'explicit-apply-required'; snapshot: 'locked-history-observation'; approval: 'not-granted' };
};
const limits = COMPOSED_RDF_DEPENDENCIES_LIMITS;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: string[]) => Object.keys(v).length === expected.length && expected.every(key => Object.hasOwn(v, key));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const sortedIds = (v: unknown, maximum: number): v is string[] => Array.isArray(v) && v.length <= maximum && v.every(isComposedRdfJobId) && v.every((id, i) => !i || v[i - 1] < id);
export const composedRdfDependencyEdgeKey = (edge: ComposedRdfDependencyEdge) => edge.sourceJobId + ':' + edge.targetJobId;
export function normalizeComposedRdfDependencySeeds(anchor: unknown, input: unknown): string[] {
  if (!isComposedRdfJobId(anchor) || !Array.isArray(input) || !input.length || input.length > limits.seeds || !input.every(isComposedRdfJobId)
    || !input.includes(anchor) || new Set(input).size !== input.length) throw new Error('dependency-selection-invalid');
  return [...input].sort();
}
/** Job-level reachability only; this does not inspect or infer any RDF resource graph. */
function graphFacts(seeds: string[], nodes: ComposedRdfDependencyNode[], edges: ComposedRdfDependencyEdge[]) {
  const outgoing = new Map(nodes.map(node => [node.jobId, [] as string[]]));
  for (const edge of edges) outgoing.get(edge.sourceJobId)!.push(edge.targetJobId);
  const depths = new Map(seeds.map(id => [id, 0])), queue = [...seeds];
  for (let at = 0; at < queue.length; at++) for (const target of outgoing.get(queue[at])!) if (!depths.has(target)) { depths.set(target, depths.get(queue[at])! + 1); queue.push(target); }
  const cyclicJobIds = nodes.filter(node => {
    const seen = new Set<string>(), pending = [...outgoing.get(node.jobId)!];
    for (let at = 0; at < pending.length; at++) {
      const id = pending[at]; if (id === node.jobId) return true;
      if (!seen.has(id)) { seen.add(id); pending.push(...outgoing.get(id)!); }
    }
    return false;
  }).map(node => node.jobId);
  return { depths, cyclicJobIds };
}
export function createComposedRdfDependencyContent(jobId: string, seedJobIds: string[], nodes: ComposedRdfDependencyNode[], edges: ComposedRdfDependencyEdge[]): Omit<ComposedRdfDependencies, 'observedAt' | 'revision'> {
  const closureJobIds = nodes.map(node => node.jobId), additionalJobIds = closureJobIds.filter(id => !seedJobIds.includes(id));
  const unavailableJobIds = nodes.filter(node => node.status !== 'readable').map(node => node.jobId), complete = unavailableJobIds.length === 0;
  const withinCompositionLimit = nodes.length <= COMPOSED_RDF_LIMITS.datasets;
  return { schemaVersion: COMPOSED_RDF_DEPENDENCIES_VERSION, jobId, seedJobIds, nodes, edges, closureJobIds, additionalJobIds, unavailableJobIds,
    cyclicJobIds: graphFacts(seedJobIds, nodes, edges).cyclicJobIds,
    summary: { complete, withinCompositionLimit, canApply: complete && withinCompositionLimit && nodes.length >= 2, closedSelection: complete && !additionalJobIds.length },
    limitations: { scope: 'active-reviewed-local-job-targets', modelReadiness: 'not-assessed', selection: 'explicit-apply-required', snapshot: 'locked-history-observation', approval: 'not-granted' } as const };
}
export const composedRdfDependenciesRevisionInput = (v: ComposedRdfDependencies) => {
  const { observedAt: _observedAt, revision: _revision, ...content } = v; return content;
};
/** Structural/derived-graph guard. The transport also checks the canonical content SHA-256. */
export function isComposedRdfDependencies(v: unknown): v is ComposedRdfDependencies {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'seedJobIds', 'observedAt', 'revision', 'nodes', 'edges', 'closureJobIds', 'additionalJobIds', 'unavailableJobIds', 'cyclicJobIds', 'summary', 'limitations'])
    || v.schemaVersion !== COMPOSED_RDF_DEPENDENCIES_VERSION || !isComposedRdfJobId(v.jobId) || !sortedIds(v.seedJobIds, limits.seeds) || !v.seedJobIds.length || !v.seedJobIds.includes(v.jobId)
    || !hash(v.revision) || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt))
    || !Array.isArray(v.nodes) || !v.nodes.length || v.nodes.length > limits.jobs || !Array.isArray(v.edges) || v.edges.length > limits.edges) return false;
  const nodes = v.nodes as ComposedRdfDependencyNode[], edges = v.edges as ComposedRdfDependencyEdge[];
  if (!nodes.every((node, i) => object(node) && keys(node, ['jobId', 'depth', 'status', 'historyRevision', 'relations']) && isComposedRdfJobId(node.jobId)
    && (!i || nodes[i - 1].jobId < node.jobId) && count(node.depth, limits.jobs - 1) && COMPOSED_RDF_DEPENDENCY_STATES.includes(node.status)
    && count(node.relations, limits.relationsPerJob) && (node.status === 'readable' ? hash(node.historyRevision) : node.historyRevision === null && node.relations === 0))) return false;
  const byId = new Map(nodes.map(node => [node.jobId, node]));
  if (!v.seedJobIds.every(id => byId.has(id)) || !edges.every((edge, i) => object(edge) && keys(edge, ['sourceJobId', 'targetJobId', 'relations', 'childSourceRelations', 'childTargetRelations'])
    && byId.get(edge.sourceJobId)?.status === 'readable' && byId.has(edge.targetJobId) && (!i || composedRdfDependencyEdgeKey(edges[i - 1]) < composedRdfDependencyEdgeKey(edge))
    && count(edge.relations, limits.relationsPerJob) && edge.relations > 0 && count(edge.childSourceRelations, edge.relations) && count(edge.childTargetRelations, edge.relations))) return false;
  const facts = graphFacts(v.seedJobIds, nodes, edges);
  if (nodes.some(node => facts.depths.get(node.jobId) !== node.depth || edges.filter(edge => edge.sourceJobId === node.jobId).reduce((sum, edge) => sum + edge.relations, 0) !== node.relations)) return false;
  const content = createComposedRdfDependencyContent(v.jobId, v.seedJobIds, nodes, edges);
  return workbenchDraftJson(composedRdfDependenciesRevisionInput(v as ComposedRdfDependencies)) === workbenchDraftJson(content);
}
