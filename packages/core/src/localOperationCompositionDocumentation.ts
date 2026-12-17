import { COMPOSED_RDF_VERSION, COMPOSED_RDF_LIMITS } from './composedRdfContract.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid' };
const ids = { type: 'array', minItems: 2, maxItems: COMPOSED_RDF_LIMITS.datasets, uniqueItems: true, items: uuid, description: 'Explicit selected lowercase UUID v4 jobs, including path job. Normalized sorted order; targets must be selected explicitly, with optional enforced local closure.' };
const requestPolicy = { type: 'object', additionalProperties: false, properties: { acyclic: { type: 'boolean' }, connected: { type: 'boolean' }, closedLocalTargets: { type: 'boolean', description: 'Require every active reviewed local target of every selected job to be selected. This enforces recursive job closure without implicit selection or remote IRI traversal. Defaults disabled.' } } };
const policy = { type: 'object', additionalProperties: false, properties: { acyclic: { const: true }, connected: { const: true }, closedLocalTargets: { const: true } } };
export const localCompositionSchemas = {
  LocalCompositionSelection: { type: 'object', additionalProperties: false, required: ['jobIds'], properties: { jobIds: ids, policy: requestPolicy },
    description: 'Composed-rdf-retain only. Explicit 2-12 job selection and joint rules. Defaults disabled; false flags are omitted in canonical stored requests. Fresh retries retain this same normalized selection/policy.' },
  LocalCompositionInput: { type: 'object', additionalProperties: false,
    required: ['jobIds', 'policy', 'methodVersion', 'revision', 'nquadsSha256', 'bytes', 'statements', 'validationJobIds'],
    properties: { jobIds: ids, policy, methodVersion: { const: COMPOSED_RDF_VERSION }, revision: hash, nquadsSha256: hash,
      bytes: { type: 'integer', minimum: 1, maximum: 16 * 1024 * 1024 }, statements: { type: 'integer', minimum: 1, maximum: 100000 },
      validationJobIds: { type: 'array', minItems: 2, maxItems: 36, uniqueItems: true, items: uuid,
        description: 'Sorted selected sources plus directly required validation targets. All selected IDs included. Foreign pending participants appear as dependencies, independent of history paging. No reservation before execution.' } },
    description: 'Compact exact composition observation, with no RDF/sample/CSV values. Semantic revision binds component/target evidence, rules and output. Recomputed under ordered selected/direct-target locks for preview and execution, together with ordinary anchor inventory/profile/code/identity bindings.' },
  LocalCompositionResult: { type: 'object', additionalProperties: false, required: ['entry', 'alreadyRetained', 'auditRecorded'],
    properties: { entry: ref('ComposedRdfRetainedEntry'), alreadyRetained: { type: 'boolean' }, auditRecorded: { type: ['boolean', 'null'] } },
    description: 'Historical snapshot observed at execution completion, pinned by receipt hash and matching accepted revision, selection, rules and bytes. Reused snapshots keep original producer/time/rationale. auditRecorded is null on reuse, otherwise separate post-commit event delivery. Not a fresh file/source check at later observation time. Parent auditRecorded describes operation completion.' }
};
