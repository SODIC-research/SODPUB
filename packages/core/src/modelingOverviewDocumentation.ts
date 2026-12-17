import { MODELING_OVERVIEW_VERSION, MODELING_OVERVIEW_LIMITS, MODELING_OVERVIEW_EDITORS } from './modelingOverview.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const text = (maximum: number) => ({ type: 'string', maxLength: maximum });
const position = { type: 'integer', minimum: 0, maximum: 19999 };
const positions = { type: 'array', maxItems: 4, uniqueItems: true, items: position };
const status = { enum: ['current', 'stale', 'retained', 'missing'] };
const editor = { enum: [...MODELING_OVERVIEW_EDITORS] };
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const object = (required: string[], properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required, properties });
export function modelingOverviewSchemas(referencePolicy: Record<string, unknown>) {
  return {
    ModelingOverview: { ...object(['schemaVersion', 'jobId', 'revision', 'modelStateRevision', 'observedAt', 'source', 'scope', 'nodes', 'relationships', 'literals', 'columns'], {
      schemaVersion: { const: MODELING_OVERVIEW_VERSION }, jobId: { type: 'string', format: 'uuid' }, revision: hash, modelStateRevision: hash, observedAt: { type: 'string', format: 'date-time' },
      source: object(['csvSha256', 'csvwSha256', 'rows', 'columns'], { csvSha256: hash, csvwSha256: hash, rows: { type: 'integer', minimum: 0 }, columns: { type: 'integer', minimum: 1, maximum: 20000 } }),
      scope: object(['primaryAndChildren', 'localRelationships', 'literalReviews', 'separateTargets', 'approvalsGranted', 'rdfGenerated'], {
        primaryAndChildren: { const: 'existing-source-checks' }, localRelationships: { const: 'existing-source-checks' }, literalReviews: { const: 'retained-only' }, separateTargets: { const: 'retained-only' }, approvalsGranted: { const: false }, rdfGenerated: { const: false }
      }),
      nodes: { type: 'array', minItems: 1, maxItems: MODELING_OVERVIEW_LIMITS.nodes, items: ref('ModelingOverviewNode') },
      relationships: { type: 'array', maxItems: MODELING_OVERVIEW_LIMITS.relationships, items: ref('ModelingOverviewRelationship') },
      literals: { type: 'array', maxItems: MODELING_OVERVIEW_LIMITS.literals, items: ref('ModelingOverviewLiteral') },
      columns: { type: 'array', maxItems: MODELING_OVERVIEW_LIMITS.columns, items: object(['columnIndex', 'name'], { columnIndex: position, name: { oneOf: [{ type: 'null' }, ref('ModelingOverviewColumnName')] } }) }
    }), description: 'Complete bounded source-owned model inventory under one source lock and shared bounded CSV/CSVW context. Existing source checks apply to primary/child models and local relationships. Literal reviews and separate target snapshots are retained-only, never current-target or export-readiness proof. No source-row values, model edits, RDF generation, portal request or approval. Refuses incomplete/oversized response instead of a successful prefix; at most 1 MiB.' },
    ModelingOverviewNode: object(['id', 'kind', 'status', 'editor', 'identifierColumns', 'classIRIs', 'iriPrefix', 'conditionalRules'], {
      id: text(160), kind: { enum: ['primary', 'child', 'target'] }, status, editor, key: text(32), targetJobId: { type: 'string', format: 'uuid' }, targetSnapshotSha256: hash,
      identifierColumns: positions, classIRIs: { type: 'array', maxItems: 12, items: text(4096) }, iriPrefix: { type: ['string', 'null'], maxLength: 4096 }, conditionalRules: { type: 'integer', minimum: 0, maximum: 8 }
    }),
    ModelingOverviewRelationship: object(['id', 'source', 'target', 'propertyIRI', 'status', 'editor', 'mode', 'columnIndices'], {
      id: hash, source: text(160), target: text(160), propertyIRI: text(4096), status, editor, mode: { enum: ['hierarchy', 'same-row', 'columns'] }, columnIndices: positions, referencePolicy
    }),
    ModelingOverviewLiteral: object(['id', 'source', 'columnIndex', 'propertyIRI', 'datatype', 'status', 'editor', 'explicitRules'], {
      id: hash, source: text(160), columnIndex: position, propertyIRI: text(4096), datatype: { type: ['string', 'null'], maxLength: 160 }, language: { type: 'string', minLength: 1, maxLength: 63, description: 'Retained explicit canonical text language, not language detection.' }, status: { const: 'retained' }, editor: { enum: ['literals', 'children'] }, explicitRules: { type: 'boolean' }
    }),
    ModelingOverviewColumnName: { ...object(['text', 'codeUnits', 'truncated'], { text: text(MODELING_OVERVIEW_LIMITS.labelUnits), codeUnits: { type: 'integer', minimum: 0 }, truncated: { type: 'boolean' } }),
      description: 'Current source header excerpt only; no source data values. Null in the parent column record means a retained positional choice is outside current source columns. Retained target identifiers have their own positions and no current-source header label.' }
  };
}
