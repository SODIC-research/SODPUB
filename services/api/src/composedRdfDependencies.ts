import path from 'node:path';
import { COMPOSED_RDF_DEPENDENCIES_LIMITS as limits, isComposedRdfJobId, normalizeComposedRdfDependencySeeds, composedRdfDependencyEdgeKey,
  createComposedRdfDependencyContent, isComposedRdfDependencies, workbenchDraftJson, type ComposedRdfDependencyNode, type ComposedRdfDependencyEdge, type ComposedRdfDependencies } from '@sodpub/core';
import { checkedComposedRdfJob, ComposedRdfError } from './composedRdf.js';
import { readTargetRelationReviews } from './targetRelationReviews.js';
import { withMetadataLock, withMetadataLocks } from './metadataMutation.js';
import { archiveDigest } from './archivalFiles.js';

type Observed = { node: ComposedRdfDependencyNode; edges: ComposedRdfDependencyEdge[] };
const lockDir = (dataDir: string, jobId: string) => path.join(path.resolve(dataDir), jobId, 'sodpub-output');
/** Caller holds this job's metadata lock. Only retained accepted relationship history is inspected. */
async function observeUnlocked(dataDir: string, jobId: string, depth: number): Promise<Observed> {
  const unavailable = (status: ComposedRdfDependencyNode['status']): Observed => ({ node: { jobId, depth, status, historyRevision: null, relations: 0 }, edges: [] });
  let source: Awaited<ReturnType<typeof checkedComposedRdfJob>>;
  try { source = await checkedComposedRdfJob(dataDir, jobId); }
  catch (error) { return unavailable(error instanceof ComposedRdfError && error.code === 'composed-csv-review-required' ? 'csv-review-required' : 'source-unavailable'); }
  try {
    const history = await readTargetRelationReviews(source.lockDir), grouped = new Map<string, ComposedRdfDependencyEdge>();
    for (const review of history.active) {
      if (!isComposedRdfJobId(review.targetJobId)) return unavailable('history-unavailable');
      const edge = grouped.get(review.targetJobId) ?? { sourceJobId: jobId, targetJobId: review.targetJobId, relations: 0, childSourceRelations: 0, childTargetRelations: 0 };
      edge.relations++; if (review.sourceResourceKey !== undefined) edge.childSourceRelations++; if (review.targetResourceKey !== undefined) edge.childTargetRelations++;
      grouped.set(review.targetJobId, edge);
    }
    return { node: { jobId, depth, status: 'readable', historyRevision: history.revision, relations: history.active.length },
      edges: [...grouped.values()].sort((a, b) => composedRdfDependencyEdgeKey(a) < composedRdfDependencyEdgeKey(b) ? -1 : composedRdfDependencyEdgeKey(a) > composedRdfDependencyEdgeKey(b) ? 1 : 0) };
  } catch { return unavailable('history-unavailable'); }
}
/** Discover bounded recursive scope, then reobserve the complete set under one globally ordered lock boundary. */
export async function inspectComposedRdfDependencies(dataDir: string, jobId: string, query: unknown): Promise<ComposedRdfDependencies> {
  let seeds: string[];
  try {
    if (query !== undefined && (typeof query !== 'string' || query.length > limits.queryBytes)) throw new Error();
    seeds = normalizeComposedRdfDependencySeeds(jobId, query === undefined ? [jobId] : JSON.parse(query as string));
  } catch { throw new ComposedRdfError('composed-dependency-selection-invalid', 422); }
  const depths = new Map(seeds.map(id => [id, 0])), queue = [...seeds], discovered = new Map<string, Observed>();
  for (let at = 0; at < queue.length; at++) {
    const id = queue[at], observed = await withMetadataLock(lockDir(dataDir, id), () => observeUnlocked(dataDir, id, depths.get(id)!));
    discovered.set(id, observed);
    for (const edge of observed.edges) if (!depths.has(edge.targetJobId)) {
      if (depths.size >= limits.jobs) throw new ComposedRdfError('composed-dependency-scope-limit', 413);
      depths.set(edge.targetJobId, depths.get(id)! + 1); queue.push(edge.targetJobId);
    }
  }
  const ids = [...depths.keys()].sort();
  return withMetadataLocks(ids.map(id => lockDir(dataDir, id)), async () => {
    const nodes: ComposedRdfDependencyNode[] = [], edges: ComposedRdfDependencyEdge[] = [];
    for (const id of ids) {
      const checked = await observeUnlocked(dataDir, id, depths.get(id)!);
      if (workbenchDraftJson(checked) !== workbenchDraftJson(discovered.get(id))) throw new ComposedRdfError('composed-context-changed', 409, id);
      nodes.push(checked.node); edges.push(...checked.edges);
    }
    edges.sort((a, b) => composedRdfDependencyEdgeKey(a) < composedRdfDependencyEdgeKey(b) ? -1 : composedRdfDependencyEdgeKey(a) > composedRdfDependencyEdgeKey(b) ? 1 : 0);
    const content = createComposedRdfDependencyContent(jobId, seeds, nodes, edges);
    const result: ComposedRdfDependencies = { ...content, observedAt: new Date().toISOString(), revision: archiveDigest(workbenchDraftJson(content)) };
    if (!isComposedRdfDependencies(result)) throw new ComposedRdfError('composed-dependency-observation-invalid', 503);
    if (Buffer.byteLength(JSON.stringify(result)) > limits.responseBytes) throw new ComposedRdfError('composed-dependency-response-limit', 413);
    return result;
  });
}
