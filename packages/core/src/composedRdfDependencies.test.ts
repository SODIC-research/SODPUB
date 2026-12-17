import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createComposedRdfDependencyContent, isComposedRdfDependencies, normalizeComposedRdfDependencySeeds,
  type ComposedRdfDependencyNode, type ComposedRdfDependencyEdge, type ComposedRdfDependencies } from './composedRdfDependencies.js';
import { workbenchDraftJson } from './workbenchDrafts.js';
import { COMPOSED_RDF_LIMITS } from './composedRdfContract.js';

const id = (n: number) => n.toString(16).padStart(8, '0') + '-1111-4111-8111-111111111111';
const edge = (source: number, target: number): ComposedRdfDependencyEdge => ({ sourceJobId: id(source), targetJobId: id(target), relations: 1, childSourceRelations: 0, childTargetRelations: 0 });
const node = (n: number, depth: number, relations: number, status: ComposedRdfDependencyNode['status'] = 'readable'): ComposedRdfDependencyNode => ({
  jobId: id(n), depth, relations, status, historyRevision: status === 'readable' ? 'a'.repeat(64) : null
});
function observation(seeds: number[], nodes: ComposedRdfDependencyNode[], edges: ComposedRdfDependencyEdge[]): ComposedRdfDependencies {
  const content = createComposedRdfDependencyContent(id(seeds[0]), seeds.map(id).sort(), nodes, edges);
  return { ...content, observedAt: '2026-10-21T12:00:00Z', revision: createHash('sha256').update(workbenchDraftJson(content)).digest('hex') };
}
test('dependency chains propose every reachable job and preserve shortest distances from multiple seeds', () => {
  const result = observation([1], [node(1, 0, 1), node(2, 1, 1), node(3, 2, 0)], [edge(1, 2), edge(2, 3)]);
  assert.deepEqual(result.closureJobIds, [1, 2, 3].map(id)); assert.deepEqual(result.additionalJobIds, [2, 3].map(id));
  assert.deepEqual(result.summary, { complete: true, withinCompositionLimit: true, canApply: true, closedSelection: false });
  assert.equal(isComposedRdfDependencies(result), true);
  const multiple = observation([1, 3], [node(1, 0, 1), node(2, 1, 1), node(3, 0, 1), node(4, 1, 0)], [edge(1, 2), edge(2, 3), edge(3, 4)]);
  assert.equal(isComposedRdfDependencies(multiple), true);
  multiple.nodes[3].depth = 3; assert.equal(isComposedRdfDependencies(multiple), false);
});
test('job cycles remain informative while unavailable histories make proposals incomplete', () => {
  const cycle = observation([1], [node(1, 0, 1), node(2, 1, 1), node(3, 2, 1)], [edge(1, 2), edge(2, 3), edge(3, 1)]);
  assert.deepEqual(cycle.cyclicJobIds, [1, 2, 3].map(id)); assert.equal(cycle.summary.canApply, true); assert.equal(isComposedRdfDependencies(cycle), true);
  const missing = observation([1], [node(1, 0, 1), node(2, 1, 0, 'source-unavailable')], [edge(1, 2)]);
  assert.deepEqual(missing.unavailableJobIds, [id(2)]); assert.equal(missing.summary.complete, false); assert.equal(missing.summary.canApply, false);
  assert.equal(isComposedRdfDependencies(missing), true);
  missing.summary.canApply = true; assert.equal(isComposedRdfDependencies(missing), false);
});
test('complete scopes beyond the export limit remain observable without truncated proposals', () => {
  const size = COMPOSED_RDF_LIMITS.datasets + 1;
  const nodes = Array.from({ length: size }, (_, i) => node(i + 1, i, i === size - 1 ? 0 : 1));
  const result = observation([1], nodes, Array.from({ length: size - 1 }, (_, i) => edge(i + 1, i + 2)));
  assert.equal(result.summary.complete, true); assert.equal(result.summary.withinCompositionLimit, false); assert.equal(result.summary.canApply, false);
  assert.equal(result.nodes.length, size); assert.equal(isComposedRdfDependencies(result), true);
});
test('dependency guards reject disconnected inventions, duplicate pairs and inconsistent child or relation counts', () => {
  const result = observation([1], [node(1, 0, 1), node(2, 1, 0)], [edge(1, 2)]);
  for (const mutate of [
    (v: ComposedRdfDependencies) => v.nodes.push(node(3, 1, 0)),
    (v: ComposedRdfDependencies) => v.edges.push({ ...v.edges[0] }),
    (v: ComposedRdfDependencies) => { v.edges[0].childSourceRelations = 2; },
    (v: ComposedRdfDependencies) => { v.nodes[0].relations = 2; },
    (v: ComposedRdfDependencies) => { v.additionalJobIds = []; }
  ]) { const bad = structuredClone(result); mutate(bad); assert.equal(isComposedRdfDependencies(bad), false); }
  assert.deepEqual(normalizeComposedRdfDependencySeeds(id(1), [id(2), id(1)]), [id(1), id(2)]);
  assert.throws(() => normalizeComposedRdfDependencySeeds(id(1), [id(1), id(1)]));
  assert.throws(() => normalizeComposedRdfDependencySeeds(id(1), [id(2)]));
});
