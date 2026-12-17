import { COMPOSED_RDF_DEPENDENCIES_VERSION as version, COMPOSED_RDF_DEPENDENCIES_LIMITS as limits, COMPOSED_RDF_DEPENDENCY_STATES as states } from './composedRdfDependencies.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const count = (maximum: number) => ({ type: 'integer', minimum: 0, maximum });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const ids = (maximum: number = limits.jobs) => ({ type: 'array', maxItems: maximum, uniqueItems: true, items: uuid });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
export const composedRdfDependencySchemas = {
  ComposedRdfDependencyNode: { ...object({ jobId: uuid, depth: count(limits.jobs - 1), status: { enum: [...states] },
    historyRevision: { anyOf: [hash, { type: 'null' }] }, relations: count(limits.relationsPerJob) }),
    description: 'One discovered local job. depth is shortest directed reference distance from any seed. A readable node binds the full current accepted-relationship history revision, not model/RDF validity. Other states have null historyRevision, zero observed relations and no outgoing edges; further dependencies may be unknown.' },
  ComposedRdfDependencyEdge: { ...object({ sourceJobId: uuid, targetJobId: uuid, relations: { ...count(limits.relationsPerJob), minimum: 1 },
    childSourceRelations: count(limits.relationsPerJob), childTargetRelations: count(limits.relationsPerJob) }),
    description: 'All active accepted cross-job relationship selections for one directed source/target job pair, including primary/child sources and primary/child targets. Child counts can overlap and each is bounded by relations. No row counts, values, property claims or semantic validity are inferred.' },
  ComposedRdfDependencies: { ...object({ schemaVersion: { const: version }, jobId: uuid, seedJobIds: { ...ids(limits.seeds), minItems: 1 },
    observedAt: { type: 'string', format: 'date-time', maxLength: 40 }, revision: hash,
    nodes: { type: 'array', minItems: 1, maxItems: limits.jobs, items: ref('ComposedRdfDependencyNode') },
    edges: { type: 'array', maxItems: limits.edges, items: ref('ComposedRdfDependencyEdge') }, closureJobIds: { ...ids(), minItems: 1 },
    additionalJobIds: ids(), unavailableJobIds: ids(), cyclicJobIds: ids(),
    summary: object({ complete: { type: 'boolean' }, withinCompositionLimit: { type: 'boolean' }, canApply: { type: 'boolean' }, closedSelection: { type: 'boolean' } }),
    limitations: object({ scope: { const: 'active-reviewed-local-job-targets' }, modelReadiness: { const: 'not-assessed' }, selection: { const: 'explicit-apply-required' },
      snapshot: { const: 'locked-history-observation' }, approval: { const: 'not-granted' } }) }),
    description: 'Read-only recursive job dependency planning, at most 256 KiB. Sorted seeds/closure and source-target edges, exact history bindings, unavailable states, shortest depths and job-cycle observations are recomputed/guarded. Discovery is reread under globally ordered complete-scope locks; changes conflict. revision is canonical content SHA-256 excluding observedAt/revision. canApply requires all histories readable and 2–12 jobs. This only proposes draft identifiers: no current RDF generation/review validation, automatic graph copying, queue dispatch, snapshot, audit, portal action or approval. Missing histories make the closure incomplete; job-level cycles do not establish RDF resource cycles.' }
};
