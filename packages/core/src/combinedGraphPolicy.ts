import type { inspectCombinedRelationGraph } from './combinedRelationGraph.js';

export type CombinedGraphPolicy = { acyclic?: true; maxIncomingSources?: number; connected?: true; maxOutgoingTargets?: number; requireOutgoingReferences?: true };
export type CombinedGraphPolicyAssessment = {
  methodVersion: string; policy: CombinedGraphPolicy; passed: boolean; cyclicGroups: number; cyclicReferences: number;
  incomingSources?: { maximum: number; observedMaximum: number; aboveMaximum: number; findings: { targetIRI: string; sources: number }[] };
  outgoingTargets?: { maximum: number; observedMaximum: number; aboveMaximum: number; findings: { sourceIRI: string; targets: number }[] };
  connectivity?: { groups: number; entities: number; isolatedEntities: number };
  primarySourceCoverage?: { sourceEntities: number; withOutgoingReferences: number; withoutOutgoingReferences: number; findings: { row: number; sourceIRI: string }[] };
};
export function normalizeCombinedGraphPolicy(value: unknown): CombinedGraphPolicy | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some(key => !['acyclic', 'maxIncomingSources', 'connected', 'maxOutgoingTargets', 'requireOutgoingReferences'].includes(key))) throw new Error('Invalid combined graph policy');
  const input = value as { acyclic?: unknown; maxIncomingSources?: unknown; connected?: unknown; maxOutgoingTargets?: unknown; requireOutgoingReferences?: unknown };
  if (input.acyclic !== undefined && typeof input.acyclic !== 'boolean') throw new Error('Invalid combined graph policy');
  if (input.connected !== undefined && typeof input.connected !== 'boolean') throw new Error('Invalid combined graph policy');
  if (input.requireOutgoingReferences !== undefined && typeof input.requireOutgoingReferences !== 'boolean') throw new Error('Invalid combined graph policy');
  if (input.maxIncomingSources !== undefined && (typeof input.maxIncomingSources !== 'number' || !Number.isSafeInteger(input.maxIncomingSources)
    || input.maxIncomingSources < 0 || input.maxIncomingSources > 100000)) throw new Error('Invalid combined graph policy');
  if (input.maxOutgoingTargets !== undefined && (typeof input.maxOutgoingTargets !== 'number' || !Number.isSafeInteger(input.maxOutgoingTargets)
    || input.maxOutgoingTargets < 0 || input.maxOutgoingTargets > 100000)) throw new Error('Invalid combined graph policy');
  const policy: CombinedGraphPolicy = { ...(input.acyclic ? { acyclic: true } : {}), ...(input.maxIncomingSources !== undefined ? { maxIncomingSources: input.maxIncomingSources as number } : {}), ...(input.connected ? { connected: true } : {}), ...(input.maxOutgoingTargets !== undefined ? { maxOutgoingTargets: input.maxOutgoingTargets as number } : {}), ...(input.requireOutgoingReferences ? { requireOutgoingReferences: true } : {}) };
  return Object.keys(policy).length ? policy : undefined;
}
export function assessCombinedGraphPolicy(report: ReturnType<typeof inspectCombinedRelationGraph> | undefined, policy: CombinedGraphPolicy): CombinedGraphPolicyAssessment {
  if (policy.requireOutgoingReferences) {
    const coverage = report?.primarySourceCoverage;
    if (!coverage || [coverage.sourceEntities, coverage.withOutgoingReferences, coverage.withoutOutgoingReferences].some(count => !Number.isSafeInteger(count) || count < 0 || count > 100000)
      || coverage.withOutgoingReferences + coverage.withoutOutgoingReferences !== coverage.sourceEntities || !Array.isArray(coverage.findings) || coverage.findings.length > 20
      || coverage.findings.some(entry => !Number.isSafeInteger(entry.row) || entry.row < 1 || entry.row > 100000 || typeof entry.sourceIRI !== 'string')) throw new Error('Missing or invalid primary source coverage evidence');
    const { requireOutgoingReferences, ...other } = policy;
    const assessment = assessCombinedGraphPolicy(report, other);
    return { ...assessment, methodVersion: 'sodpub-combined-graph-policy-5', policy,
      passed: assessment.passed && coverage.sourceEntities > 0 && coverage.withoutOutgoingReferences === 0,
      primarySourceCoverage: { ...coverage, findings: coverage.findings.map(entry => ({ ...entry })) } };
  }
  if (policy.maxOutgoingTargets !== undefined) {
    if (!report?.outgoingTargets || !Array.isArray(report.outgoingTargets.distribution) || !Array.isArray(report.outgoingTargets.findings)) throw new Error('Missing outgoing target evidence');
    const { maxOutgoingTargets, ...other } = policy, outgoing = report.outgoingTargets;
    const assessment = assessCombinedGraphPolicy(report, other);
    const aboveMaximum = outgoing.distribution.reduce((count, entry) => count + (entry.targets > maxOutgoingTargets ? entry.sources : 0), 0);
    return { ...assessment, methodVersion: 'sodpub-combined-graph-policy-4', policy, passed: assessment.passed && aboveMaximum === 0,
      outgoingTargets: { maximum: maxOutgoingTargets, observedMaximum: outgoing.maximum, aboveMaximum,
        findings: outgoing.findings.filter(entry => entry.targets > maxOutgoingTargets).slice(0, 20) } };
  }
  if (policy.connected) {
    if (!report?.connectivity) throw new Error('Missing source connectivity evidence');
    const { connected, ...other } = policy;
    const assessment = assessOtherPolicies(report, other);
    return { ...assessment, methodVersion: 'sodpub-combined-graph-policy-3', policy,
      passed: assessment.passed && report.connectivity.groups === 1,
      connectivity: { groups: report.connectivity.groups, entities: report.connectivity.entities, isolatedEntities: report.connectivity.isolatedEntities } };
  }
  return assessOtherPolicies(report, policy);
}
function assessOtherPolicies(report: ReturnType<typeof inspectCombinedRelationGraph> | undefined, policy: CombinedGraphPolicy) {
  const acyclicPassed = !policy.acyclic || (report?.cyclicGroups ?? 0) === 0;
  if (policy.maxIncomingSources !== undefined) {
    if (report && (!report.incomingSources || !Array.isArray(report.incomingSources.distribution) || !Array.isArray(report.incomingSources.findings))) throw new Error('Missing incoming source evidence');
    const incoming = report?.incomingSources;
    const aboveMaximum = incoming?.distribution.reduce((count, entry) => count + (entry.sources > policy.maxIncomingSources! ? entry.targets : 0), 0) ?? 0;
    return { methodVersion: 'sodpub-combined-graph-policy-2', policy, passed: acyclicPassed && aboveMaximum === 0,
      cyclicGroups: report?.cyclicGroups ?? 0, cyclicReferences: report?.cyclicReferences ?? 0,
      incomingSources: { maximum: policy.maxIncomingSources, observedMaximum: incoming?.maximum ?? 0, aboveMaximum,
        findings: incoming?.findings.filter(entry => entry.sources > policy.maxIncomingSources!).slice(0, 20) ?? [] } };
  }
  return { methodVersion: 'sodpub-combined-graph-policy-1', policy, passed: acyclicPassed,
    cyclicGroups: report?.cyclicGroups ?? 0, cyclicReferences: report?.cyclicReferences ?? 0 };
}
export function enforceCombinedGraphPolicy(report: ReturnType<typeof inspectCombinedRelationGraph> | undefined, policy?: CombinedGraphPolicy) {
  if (!policy || assessCombinedGraphPolicy(report, policy).passed) return;
  if (policy.requireOutgoingReferences) throw new Error('Combined relationships violate the confirmed primary-source coverage or other export policy');
  if (policy.maxOutgoingTargets !== undefined) throw new Error('Combined relationships violate the confirmed outgoing-target or other export policy');
  throw new Error(policy.connected ? 'Combined relationships violate the confirmed connectivity or other export policy' : policy.maxIncomingSources === undefined
    ? 'Combined relationships violate the confirmed acyclic export policy' : 'Combined relationships violate the confirmed incoming-source or acyclic export policy');
}
