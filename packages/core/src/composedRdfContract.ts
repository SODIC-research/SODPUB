export const COMPOSED_RDF_VERSION = 'sodpub-composed-rdf-1';
export const COMPOSED_RDF_LIMITS = { datasets: 12, lockJobs: 36, statements: 100000, inputBytes: 16 * 1024 * 1024, outputBytes: 16 * 1024 * 1024, previewBytes: 256 * 1024, findings: 20 } as const;
export type ComposedRdfPolicy = { acyclic?: true; connected?: true; closedLocalTargets?: true };
export type ComposedRdfComponent = { jobId: string; graphIRI: string; revision: string; turtleSha256: string; triples: number; subjects: number; allSubjects: number };
export type ComposedRdfReport = {
  graphs: number; statements: number; subjects: number; objectLinks: number; externalTargets: number; externalTargetExamples: string[];
  collisions: number; collisionExamples: { subjectIRI: string; graphIRIs: string[] }[];
  topology: { cyclicGroups: number; cyclicEntities: number; cyclicReferences: number; groups: number; entities: number; isolatedEntities: number;
    findings: { sourceIRI: string; targetIRI: string; propertyIRI: string; graphIRI: string; statementOrdinal: number }[] };
  policyPassed: boolean; exportable: boolean;
};
export type ComposedRdfPreview = {
  schemaVersion: 'sodpub-composed-rdf-preview-1'; methodVersion: typeof COMPOSED_RDF_VERSION;
  jobId: string; jobIds: string[]; validationJobIds: string[]; observedAt: string; revision: string;
  components: ComposedRdfComponent[]; policy: ComposedRdfPolicy; report: ComposedRdfReport; nquadsSha256: string; bytes: number; sample: string;
  limitations: { selection: 'explicit-local-jobs'; namedGraphs: 'source-job-provenance'; targetTraversal: 'not-performed'; domainApproval: 'not-granted'; retention: 'not-stored' };
};
export const isComposedRdfJobId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export const composedRdfGraphIRI = (jobId: string) => 'urn:sodpub:graph:job:' + jobId;
/** Same exact content binding for live observations and retained historical verification. */
export const composedRdfRevisionInput = (v: ComposedRdfPreview) => ({ methodVersion: v.methodVersion, jobId: v.jobId, jobIds: v.jobIds,
  validationJobIds: v.validationJobIds, components: v.components, policy: v.policy, report: v.report, nquadsSha256: v.nquadsSha256, bytes: v.bytes });
const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: readonly string[]) => Object.keys(v).every(key => allowed.includes(key));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = (v: unknown, max: number = COMPOSED_RDF_LIMITS.statements) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const iri = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 65536;
const array = (v: unknown, max: number, valid: (v: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.length <= max && v.every(valid);
export function normalizeComposedRdfPolicy(v: unknown): ComposedRdfPolicy {
  if (v === undefined) return {};
  if (!object(v) || !keys(v, ['acyclic', 'connected', 'closedLocalTargets']) || ['acyclic', 'connected', 'closedLocalTargets'].some(key => v[key] !== undefined && typeof v[key] !== 'boolean')) throw new Error('Invalid composed graph policy');
  return { ...(v.acyclic ? { acyclic: true as const } : {}), ...(v.connected ? { connected: true as const } : {}), ...(v.closedLocalTargets ? { closedLocalTargets: true as const } : {}) };
}
export function normalizeComposedRdfJobs(anchor: unknown, v: unknown): string[] {
  if (!isComposedRdfJobId(anchor) || !Array.isArray(v) || v.length < 2 || v.length > COMPOSED_RDF_LIMITS.datasets
    || !v.every(isComposedRdfJobId) || new Set(v).size !== v.length || !v.includes(anchor)) throw new Error('Select two to twelve distinct local datasets including the current job');
  return [...v].sort();
}

/** Safe observation only. It never authorizes a retained export, review or portal action. */
export function isComposedRdfPreview(v: unknown): v is ComposedRdfPreview {
  if (!object(v) || !keys(v, ['schemaVersion', 'methodVersion', 'jobId', 'jobIds', 'validationJobIds', 'observedAt', 'revision', 'components', 'policy', 'report', 'nquadsSha256', 'bytes', 'sample', 'limitations'])
    || v.schemaVersion !== 'sodpub-composed-rdf-preview-1' || v.methodVersion !== COMPOSED_RDF_VERSION || !isComposedRdfJobId(v.jobId)
    || !array(v.jobIds, COMPOSED_RDF_LIMITS.datasets, isComposedRdfJobId) || v.jobIds.length < 2 || !v.jobIds.includes(v.jobId)
    || JSON.stringify(v.jobIds) !== JSON.stringify([...new Set(v.jobIds)].sort())
    || !array(v.validationJobIds, COMPOSED_RDF_LIMITS.lockJobs, isComposedRdfJobId) || !v.jobIds.every(id => (v.validationJobIds as unknown[]).includes(id))
    || JSON.stringify(v.validationJobIds) !== JSON.stringify([...new Set(v.validationJobIds)].sort())
    || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt)) || !hash(v.revision) || !hash(v.nquadsSha256)
    || !count(v.bytes, COMPOSED_RDF_LIMITS.outputBytes) || typeof v.sample !== 'string' || v.sample.length > 4000 || !object(v.policy)) return false;
  if (!keys(v.policy, ['acyclic', 'connected', 'closedLocalTargets']) || Object.values(v.policy).some(value => value !== true)) return false;
  if (!array(v.components, COMPOSED_RDF_LIMITS.datasets, c => object(c) && keys(c, ['jobId', 'graphIRI', 'revision', 'turtleSha256', 'triples', 'subjects', 'allSubjects'])
    && isComposedRdfJobId(c.jobId) && c.graphIRI === composedRdfGraphIRI(c.jobId) && hash(c.revision) && hash(c.turtleSha256)
    && count(c.triples) && count(c.subjects) && Number(c.subjects) > 0 && count(c.allSubjects)
    && Number(c.allSubjects) >= Number(c.subjects) && Number(c.triples) >= Number(c.allSubjects))
    || v.components.length !== v.jobIds.length || !v.components.every((c, i) => (c as ComposedRdfComponent).jobId === (v.jobIds as string[])[i])) return false;
  const r = v.report;
  if (!object(r) || !keys(r, ['graphs', 'statements', 'subjects', 'objectLinks', 'externalTargets', 'externalTargetExamples', 'collisions', 'collisionExamples', 'topology', 'policyPassed', 'exportable'])
    || r.graphs !== v.jobIds.length || !['statements', 'subjects', 'objectLinks', 'externalTargets', 'collisions'].every(key => count(r[key]))
    || r.statements !== (v.components as ComposedRdfComponent[]).reduce((sum, c) => sum + c.triples, 0)
    || !array(r.externalTargetExamples, 20, iri) || !array(r.collisionExamples, 20, c => object(c) && keys(c, ['subjectIRI', 'graphIRIs']) && iri(c.subjectIRI)
      && array(c.graphIRIs, COMPOSED_RDF_LIMITS.datasets, iri) && c.graphIRIs.length >= 2 && new Set(c.graphIRIs).size === c.graphIRIs.length
      && c.graphIRIs.every(g => (v.components as ComposedRdfComponent[]).some(c => c.graphIRI === g))) || !object(r.topology)
    || typeof r.policyPassed !== 'boolean' || typeof r.exportable !== 'boolean') return false;
  const top = r.topology;
  if (!keys(top, ['cyclicGroups', 'cyclicEntities', 'cyclicReferences', 'groups', 'entities', 'isolatedEntities', 'findings'])
    || !['cyclicGroups', 'cyclicEntities', 'cyclicReferences', 'groups', 'entities', 'isolatedEntities'].every(key => count(top[key], 2 * COMPOSED_RDF_LIMITS.statements))
    || !array(top.findings, 20, f => object(f) && keys(f, ['sourceIRI', 'targetIRI', 'propertyIRI', 'graphIRI', 'statementOrdinal'])
      && ['sourceIRI', 'targetIRI', 'propertyIRI'].every(key => iri(f[key])) && (v.components as ComposedRdfComponent[]).some(c => c.graphIRI === f.graphIRI)
      && count(f.statementOrdinal) && Number(f.statementOrdinal) >= 1 && Number(f.statementOrdinal) <= Number(r.statements))) return false;
  const subjectSum = (v.components as ComposedRdfComponent[]).reduce((sum, c) => sum + c.allSubjects, 0);
  if (Number(r.subjects) > subjectSum || subjectSum - Number(r.subjects) < Number(r.collisions) || subjectSum - Number(r.subjects) > (v.jobIds.length - 1) * Number(r.collisions)
    || Number(r.objectLinks) > Number(r.statements) || Number(r.subjects) > Number(r.statements)
    || r.externalTargetExamples.length > Number(r.externalTargets) || r.collisionExamples.length > Number(r.collisions)
    || top.entities !== Number(r.subjects) + Number(r.externalTargets) || Number(top.isolatedEntities) > Number(r.subjects)
    || Number(top.cyclicReferences) > Number(r.objectLinks) || Number(top.cyclicGroups) > Number(top.cyclicEntities)
    || top.findings.length > Number(top.cyclicReferences)) return false;
  const passed = (!v.policy.acyclic || top.cyclicGroups === 0) && (!v.policy.connected || top.groups === 1)
    && (!v.policy.closedLocalTargets || (v.validationJobIds as string[]).every(id => (v.jobIds as string[]).includes(id)));
  return r.policyPassed === passed && r.exportable === (passed && r.collisions === 0) && object(v.limitations)
    && keys(v.limitations, ['selection', 'namedGraphs', 'targetTraversal', 'domainApproval', 'retention'])
    && v.limitations.selection === 'explicit-local-jobs' && v.limitations.namedGraphs === 'source-job-provenance'
    && v.limitations.targetTraversal === 'not-performed' && v.limitations.domainApproval === 'not-granted' && v.limitations.retention === 'not-stored';
}
