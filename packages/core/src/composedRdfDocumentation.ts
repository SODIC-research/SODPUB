import { COMPOSED_RDF_VERSION, COMPOSED_RDF_LIMITS as limits } from './composedRdfContract.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const iri = { type: 'string', minLength: 1, maxLength: 65536 };
const count = { type: 'integer', minimum: 0, maximum: limits.statements };
const list = (items: unknown, maxItems: number) => ({ type: 'array', maxItems, items });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const selected = { ...list(uuid, limits.datasets), minItems: 2, uniqueItems: true, description: 'All explicitly selected local jobs, including the path job. Responses use sorted order. No automatic traversal/copying of unselected target graphs.' };
export const composedRdfSchemas = {
  ComposedRdfComponent: { ...object({ jobId: uuid, graphIRI: iri, revision: hash, turtleSha256: hash, triples: count, subjects: count, allSubjects: count }),
    description: 'Revalidated per-job generator output. graphIRI is urn:sodpub:graph:job:<jobId>. Original source model/evidence revision and Turtle checksum bind input. allSubjects includes primary and child resources.' },
  ComposedRdfReport: object({ graphs: { type: 'integer', minimum: 2, maximum: limits.datasets }, statements: count, subjects: count, objectLinks: count, externalTargets: count,
    externalTargetExamples: list(iri, 20), collisions: count,
    collisionExamples: list(object({ subjectIRI: iri, graphIRIs: { ...list(iri, limits.datasets), minItems: 2, uniqueItems: true } }), 20),
    topology: object({ cyclicGroups: count, cyclicEntities: { ...count, maximum: 2 * limits.statements }, cyclicReferences: count,
      groups: { ...count, maximum: 2 * limits.statements }, entities: { ...count, maximum: 2 * limits.statements }, isolatedEntities: { ...count, maximum: 2 * limits.statements },
      findings: list(object({ sourceIRI: iri, targetIRI: iri, propertyIRI: iri, graphIRI: iri, statementOrdinal: { ...count, minimum: 1 } }), 20) }),
    policyPassed: { type: 'boolean' }, exportable: { type: 'boolean', description: 'Joint rules pass and no resource IRI is owned by multiple selected graphs. This is not publication readiness.' }
  }),
  ComposedRdfPreview: { ...object({ schemaVersion: { const: 'sodpub-composed-rdf-preview-1' }, methodVersion: { const: COMPOSED_RDF_VERSION }, jobId: uuid,
    jobIds: selected, validationJobIds: { ...list(uuid, limits.lockJobs), minItems: 2, uniqueItems: true, description: 'Sorted selected sources and direct reference targets, all locked for validation. Only jobIds contribute their own statements.' },
    observedAt: { type: 'string', format: 'date-time' }, revision: hash, components: { ...list(ref('ComposedRdfComponent'), limits.datasets), minItems: 2 },
    policy: { type: 'object', additionalProperties: false, properties: { acyclic: { const: true }, connected: { const: true }, closedLocalTargets: { const: true } }, description: 'Explicit joint policy, disabled flags omitted. Per-job export policies are not inherited; no ontology constraints are inferred.' },
    report: ref('ComposedRdfReport'), nquadsSha256: hash, bytes: { type: 'integer', minimum: 0, maximum: limits.outputBytes }, sample: { type: 'string', maxLength: 4000 },
    limitations: object({ selection: { const: 'explicit-local-jobs' }, namedGraphs: { const: 'source-job-provenance' }, targetTraversal: { const: 'not-performed' }, domainApproval: { const: 'not-granted' }, retention: { const: 'not-stored' } })
  }), description: 'Read-only local multi-job inspection, at most 256 KiB JSON. Revalidates selected models/direct targets under globally ordered locks after rediscovering target history. N-Quads retain source ownership. Joint topology excludes rdf:type and includes isolated owned resources and external object endpoints. Findings identify RDF statement ordinals, never CSV rows. No server files, audit event, retained operation or approval are written.' }
};
export function composedRdfRequest(download: boolean) {
  return { required: true, content: { 'application/json': { schema: {
    type: 'object', additionalProperties: false, required: download ? ['jobIds', 'revision', 'confirmed'] : ['jobIds'], properties: {
      jobIds: selected, policy: { type: 'object', additionalProperties: false, properties: { acyclic: { type: 'boolean' }, connected: { type: 'boolean' }, closedLocalTargets: { type: 'boolean', description: 'Require every active reviewed local target of every selected job to be selected. This enforces recursive job closure without implicit selection or remote IRI traversal. Defaults disabled.' } }, description: 'Optional acyclicity and weak connectivity over joint object references, isolated owned resources and external endpoints. Excludes rdf:type. Defaults disabled.' },
      ...(download ? { revision: { ...hash, description: 'Exact preview revision binding selected component model/evidence revisions, target set, checksums, policy, report, output and method.' },
        confirmed: { const: true, description: 'Explicit checked local inspection download; no actor attestation, retained acceptance or publication approval.' } } : {})
    }
  } } } };
}
