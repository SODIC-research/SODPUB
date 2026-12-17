import { inspectCombinedRelationGraph } from './combinedRelationGraph.js';
export type ReferenceEdges = Map<string, { targetIRI: string; row: number }>;
export type MultiReferenceEdge = { sourceIRI: string; targetIRI: string; row: number; targetRow?: number; referenceIndex?: number };

/** List mode permits multiple outgoing edges; use the shared iterative SCC analysis. */
export function inspectMultiReferenceCycles(edges: MultiReferenceEdge[]) {
  const sourceRows = new Map<string, number>();
  for (const edge of edges) if (!sourceRows.has(edge.sourceIRI)) sourceRows.set(edge.sourceIRI, edge.row);
  const report = inspectCombinedRelationGraph(edges.map(edge => ({ ...edge, propertyIRI: 'urn:sodpub:reference-selection', columnIndices: [] })));
  return { cycles: report.cyclicGroups, cyclicReferences: report.cyclicReferences,
    findings: report.findings.map(edge => ({ row: edge.row, targetRow: edge.targetRow ?? sourceRows.get(edge.targetIRI)!, ...(edge.referenceIndex === undefined ? {} : { referenceIndex: edge.referenceIndex }) })) };
}

/** One outgoing edge per source in a reviewed selection. Iterative O(V + E) traversal. */
export function inspectReferenceCycles(edges: ReferenceEdges) {
  const finished = new Set<string>(), cyclic = new Set<string>();
  let cycles = 0;
  for (const start of edges.keys()) {
    if (finished.has(start)) continue;
    const path: string[] = [], positions = new Map<string, number>();
    let current = start;
    while (edges.has(current) && !finished.has(current)) {
      const previous = positions.get(current);
      if (previous !== undefined) {
        cycles++;
        for (let i = previous; i < path.length; i++) cyclic.add(path[i]);
        break;
      }
      positions.set(current, path.length); path.push(current);
      current = edges.get(current)!.targetIRI;
    }
    for (const iri of path) finished.add(iri);
  }
  const findings = [...cyclic].map(iri => ({ row: edges.get(iri)!.row, targetRow: edges.get(edges.get(iri)!.targetIRI)!.row }))
    .sort((a, b) => a.row - b.row).slice(0, 20);
  return { cycles, cyclicReferences: cyclic.size, findings };
}
