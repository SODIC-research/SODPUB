export type CombinedRelationEdge = {
  sourceIRI: string; targetIRI: string; propertyIRI: string; row: number; columnIndices: number[]; targetJobId?: string;
  nestedResourceKey?: string;
  nestedRelationKey?: string; sourceNestedResourceKey?: string; targetNestedResourceKey?: string;
  referenceIndex?: number; targetRow?: number;
};

/** Iterative strongly connected components: multiple outgoing properties may jointly close a cycle. */
export function inspectCombinedRelationGraph(edges: CombinedRelationEdge[], sourceIRIs: string[] = []) {
  if (edges.length > 100000) throw new Error('Combined relationship analysis exceeds 100000 references');
  if (sourceIRIs.length > 100000) throw new Error('Combined relationship analysis exceeds 100000 source entities');
  const outgoing = new Map<string, Set<string>>(), incoming = new Map<string, Set<string>>();
  const objectLinkSources = new Set<string>();
  const relations = new Set<string>();
  const relationKey = (edge: CombinedRelationEdge) => JSON.stringify([edge.sourceIRI, edge.propertyIRI, edge.targetIRI]);
  for (const edge of edges) {
    if (edge.propertyIRI !== 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type') objectLinkSources.add(edge.sourceIRI);
    for (const iri of [edge.sourceIRI, edge.targetIRI]) {
      if (!outgoing.has(iri)) { outgoing.set(iri, new Set()); incoming.set(iri, new Set()); }
    }
    outgoing.get(edge.sourceIRI)!.add(edge.targetIRI);
    incoming.get(edge.targetIRI)!.add(edge.sourceIRI);
    relations.add(relationKey(edge));
  }
  const visited = new Set<string>(), finished: string[] = [];
  for (const start of outgoing.keys()) {
    if (visited.has(start)) continue;
    visited.add(start);
    const stack = [{ node: start, next: outgoing.get(start)!.values() }];
    while (stack.length) {
      const current = stack[stack.length - 1], next = current.next.next();
      if (next.done) { finished.push(current.node); stack.pop(); }
      else if (!visited.has(next.value)) {
        visited.add(next.value); stack.push({ node: next.value, next: outgoing.get(next.value)!.values() });
      }
    }
  }
  const component = new Map<string, number>(), cyclic = new Set<number>();
  let cyclicEntities = 0, components = 0;
  for (let i = finished.length - 1; i >= 0; i--) {
    const start = finished[i];
    if (component.has(start)) continue;
    const id = components++, stack = [start];
    let size = 0;
    component.set(start, id);
    while (stack.length) {
      const node = stack.pop()!; size++;
      for (const previous of incoming.get(node)!) if (!component.has(previous)) { component.set(previous, id); stack.push(previous); }
    }
    if (size > 1 || outgoing.get(start)!.has(start)) { cyclic.add(id); cyclicEntities += size; }
  }
  const findings: CombinedRelationEdge[] = [], cyclicRelations = new Set<string>();
  let cyclicReferences = 0;
  for (const edge of edges) {
    const group = component.get(edge.sourceIRI)!;
    if (cyclic.has(group) && group === component.get(edge.targetIRI)) {
      cyclicReferences++; cyclicRelations.add(relationKey(edge));
      if (findings.length < 20) findings.push({ ...edge, columnIndices: [...edge.columnIndices] });
    }
  }
  const incomingSourceDistribution = new Map<number, number>();
  const incomingSourceFindings: { targetIRI: string; sources: number }[] = [];
  for (const [targetIRI, sources] of incoming) if (sources.size) {
    incomingSourceDistribution.set(sources.size, (incomingSourceDistribution.get(sources.size) ?? 0) + 1);
    incomingSourceFindings.push({ targetIRI, sources: sources.size });
  }
  incomingSourceFindings.sort((a, b) => b.sources - a.sources || (a.targetIRI < b.targetIRI ? -1 : a.targetIRI > b.targetIRI ? 1 : 0));
  const incomingSources = { targetedEntities: incomingSourceFindings.length, maximum: incomingSourceFindings[0]?.sources ?? 0,
    distribution: [...incomingSourceDistribution].sort(([a], [b]) => a - b).map(([sources, targets]) => ({ sources, targets })),
    findings: incomingSourceFindings.slice(0, 20) };
  const outgoingTargetDistribution = new Map<number, number>();
  const outgoingTargetFindings: { sourceIRI: string; targets: number }[] = [];
  for (const [sourceIRI, targets] of outgoing) if (targets.size) {
    outgoingTargetDistribution.set(targets.size, (outgoingTargetDistribution.get(targets.size) ?? 0) + 1);
    outgoingTargetFindings.push({ sourceIRI, targets: targets.size });
  }
  outgoingTargetFindings.sort((a, b) => b.targets - a.targets || (a.sourceIRI < b.sourceIRI ? -1 : a.sourceIRI > b.sourceIRI ? 1 : 0));
  const outgoingTargets = { referencingEntities: outgoingTargetFindings.length, maximum: outgoingTargetFindings[0]?.targets ?? 0,
    distribution: [...outgoingTargetDistribution].sort(([a], [b]) => a - b).map(([targets, sources]) => ({ targets, sources })), findings: outgoingTargetFindings.slice(0, 20) };
  // The explicit source list identifies primary CSV rows. Children and separate
  // targets can satisfy a link but are not additional coverage obligations.
  const primarySources = new Map<string, number>();
  sourceIRIs.forEach((iri, index) => { if (!primarySources.has(iri)) primarySources.set(iri, index + 1); });
  let withOutgoingReferences = 0;
  const uncovered: { row: number; sourceIRI: string }[] = [];
  for (const [sourceIRI, row] of primarySources) {
    if (objectLinkSources.has(sourceIRI)) withOutgoingReferences++;
    else if (uncovered.length < 20) uncovered.push({ row, sourceIRI });
  }
  const primarySourceCoverage = { sourceEntities: primarySources.size, withOutgoingReferences,
    withoutOutgoingReferences: primarySources.size - withOutgoingReferences, findings: uncovered };
  // Weak connectivity includes every reviewed source row, even if it emits no link.
  const all = new Set([...sourceIRIs, ...outgoing.keys()]), reached = new Set<string>();
  let groups = 0, isolatedEntities = 0, largestGroup = 0;
  const groupFindings: { representativeIRI: string; entities: number; isolated: boolean }[] = [];
  for (const start of [...all].sort()) {
    if (reached.has(start)) continue;
    const stack = [start]; reached.add(start); let size = 0;
    while (stack.length) {
      const current = stack.pop()!; size++;
      for (const adjacent of [outgoing.get(current), incoming.get(current)]) for (const next of adjacent ?? []) {
        if (!reached.has(next)) { reached.add(next); stack.push(next); }
      }
    }
    const isolated = size === 1 && !outgoing.get(start)?.size && !incoming.get(start)?.size;
    groups++; if (isolated) isolatedEntities++; largestGroup = Math.max(largestGroup, size);
    if (groupFindings.length < 20) groupFindings.push({ representativeIRI: start, entities: size, isolated });
  }
  const connectivity = { entities: all.size, groups, isolatedEntities, largestGroup, findings: groupFindings };
  return { methodVersion: 'sodpub-combined-relation-graph-5', connectivity, incomingSources, outgoingTargets, primarySourceCoverage, participatingEntities: outgoing.size,
    resolvedReferences: edges.length, distinctRelations: relations.size, cyclicGroups: cyclic.size, cyclicEntities,
    cyclicReferences, cyclicRelations: cyclicRelations.size, findings };
}
