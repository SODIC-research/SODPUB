import { METADATA_DRAFT_FIELDS, WORKBENCH_DRAFT_KINDS, WORKBENCH_DRAFT_LIMITS } from './workbenchDrafts.js';
import { modelingDraftSchemas } from './modelingDraftDocumentation.js';
import { WORKBENCH_DRAFT_INVENTORY_STATES } from './workbenchDraftInventory.js';
import { metadataLanguageSchemas } from './metadataLanguageDocumentation.js';

const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const nullableHash = { oneOf: [hash, { type: 'null' }] };
const uuid = { type: 'string', format: 'uuid', description: 'Lowercase UUID v4.' };
const note = { type: 'string', maxLength: 2000 };
const actor = { type: 'string', maxLength: 200, description: 'Unfinished editor text, not authenticated identity or approval.' };
const text = { type: 'string', maxLength: 1000000 };
const data = { oneOf: ['CsvReviewDraftData', 'MetadataDraftData', 'MappingDraftData', 'RowModelDraftData', 'ChildModelDraftData', 'ChildRelationDraftData', 'LiteralMappingDraftData', 'RowRelationDraftData', 'TargetRelationDraftData'].map(name => ({ $ref: '#/components/schemas/' + name })) };

export const workbenchDraftSchemas = {
  ...metadataLanguageSchemas,
  ...modelingDraftSchemas,
  WorkbenchDraftInventory: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'jobId', 'owner', 'observedAt', 'revision', 'items', 'counts', 'limitations'], properties: {
      schemaVersion: { const: 'sodpub-workbench-draft-inventory-1' }, jobId: uuid, owner: { $ref: '#/components/schemas/WorkbenchDraftOwner' },
      observedAt: { type: 'string', format: 'date-time' }, revision: { ...hash, description: 'Metadata observation token excluding time. Does not authorize writes or stand in for a per-kind source-context ETag.' },
      items: { type: 'array', minItems: WORKBENCH_DRAFT_KINDS.length, maxItems: WORKBENCH_DRAFT_KINDS.length,
        items: { $ref: '#/components/schemas/WorkbenchDraftInventoryItem' }, description: 'One item per kind in the published kind order. Each file is checked independently, without source/target locks or domain context reads.' },
      counts: { type: 'object', additionalProperties: false, required: [...WORKBENCH_DRAFT_INVENTORY_STATES],
        properties: Object.fromEntries(WORKBENCH_DRAFT_INVENTORY_STATES.map(state => [state, { type: 'integer', minimum: 0, maximum: WORKBENCH_DRAFT_KINDS.length }])) },
      limitations: { type: 'object', additionalProperties: false, required: ['sourceContext', 'approval', 'consistency'], properties: {
        sourceContext: { const: 'not-checked' }, approval: { const: 'not-granted' }, consistency: { const: 'per-record-observations' }
      } }
    }, description: 'Steward/admin, authenticated personal owner or explicitly shared installation only. Metadata without draft values, rationale or saving actor. Counts must match items. Corrupt/unreadable kinds are unavailable, never empty. Saved input does not imply current/restorable/applied/approved input. Not an atomic multi-file snapshot. GET writes nothing and remains independent of busy or unavailable dataset/target context.' },
  WorkbenchDraftInventoryItem: { type: 'object', additionalProperties: false, required: ['kind', 'state', 'version', 'updatedAt', 'contextRevision'], properties: {
    kind: { enum: [...WORKBENCH_DRAFT_KINDS] }, state: { enum: [...WORKBENCH_DRAFT_INVENTORY_STATES] },
    version: { oneOf: [uuid, { type: 'null' }] }, updatedAt: { type: ['string', 'null'], format: 'date-time' }, contextRevision: nullableHash
  }, description: 'saved requires version/time/source hash; deleted requires version/time and null source hash; empty/unavailable require all metadata fields null. Deletion is a retained tombstone, not older-version history. Opening the destination never restores or applies its inputs.' },
  WorkbenchDraftDownload: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'jobId', 'kind', 'contextRevision', 'savedAt', 'data'], properties: {
    schemaVersion: { const: 'sodpub-workbench-draft-download-1' }, jobId: uuid, kind: { enum: [...WORKBENCH_DRAFT_KINDS] }, contextRevision: nullableHash,
    savedAt: { type: ['string', 'null'], format: 'date-time' }, data
  }, description: 'Portable unfinished editor input; browser export/import format, not an HTTP mutation or authenticated receipt. Import only into the exact same job/kind/source revision, with a fresh authorized source observation, structural/column validation and explicit replacement confirmation. Maximum 8 MiB UTF-8 file. Null context cannot be restored. No automatic server save, domain application or approval.' },
  CsvReviewDraftData: { type: 'object', maxProperties: WORKBENCH_DRAFT_LIMITS.decisions, propertyNames: { maxLength: 200 }, additionalProperties: {
    type: 'object', additionalProperties: false, required: ['accepted', 'newValue', 'rationale'], properties: { accepted: { enum: [true, false, null] }, newValue: text, rationale: text }
  }, description: 'Every current suggestion ID exactly once. Null preserves an undecided choice. Saving does not submit the CSV review.' },
  MetadataDraftData: { type: 'object', additionalProperties: false, required: ['form', 'actor', 'rationale'], properties: {
    form: { type: 'object', additionalProperties: false, required: [...METADATA_DRAFT_FIELDS], properties: Object.fromEntries(METADATA_DRAFT_FIELDS.map(field => [field, text])) }, actor, rationale: note,
    languageTexts: { $ref: '#/components/schemas/MetadataLanguageForm' },
    additionalDistributions: { type: 'array', maxItems: 5, items: { $ref: '#/components/schemas/MetadataDistributionForm' } }
  }, description: 'All editor fields as unfinished strings. No domain completeness, conformance, materialization or approval is asserted.' },
  MappingDraftData: { type: 'object', additionalProperties: false, required: ['decisions', 'actor', 'rationale'], properties: {
    decisions: { type: 'array', maxItems: WORKBENCH_DRAFT_LIMITS.decisions, items: { oneOf: [
      { type: 'object', additionalProperties: false, required: ['columnIndex', 'decision', 'termId'], properties: { columnIndex: { type: 'integer', minimum: 0 }, decision: { const: 'accepted' }, termId: { type: 'string', maxLength: 200 } } },
      { type: 'object', additionalProperties: false, required: ['columnIndex', 'decision', 'termId'], properties: { columnIndex: { type: 'integer', minimum: 0 }, decision: { enum: ['pending', 'rejected'] }, termId: { type: 'null' } } }
    ] } }, datatypeOverrides: { type: 'array', maxItems: WORKBENCH_DRAFT_LIMITS.decisions, items: { enum: ['string', null] } }, actor, rationale: note
  }, description: 'Each current column exactly once, unique positional indexes and only currently eligible accepted terms under the selected automatic/text datatype. Optional datatypeOverrides must have the same length. Curated mapper only; imported ontology model editors are separate.' },
  WorkbenchDraftOwner: { oneOf: [
    { type: 'object', additionalProperties: false, required: ['scope', 'id'], properties: { scope: { const: 'personal-account' }, id: uuid } },
    { type: 'object', additionalProperties: false, required: ['scope', 'id'], properties: { scope: { const: 'installation-shared' }, id: { const: 'installation' } } }
  ], description: 'Derived exclusively from server authentication. Personal accounts cannot select another owner, including administrators. Local/shared modes use one common installation copy.' },
  WorkbenchDraftContext: { type: 'object', required: ['revision', 'available', 'editable', 'reason'], properties: {
    revision: nullableHash, available: { type: 'boolean' }, editable: { type: 'boolean' }, reason: { type: ['string', 'null'] }
  }, description: 'Current editor context and stage eligibility. Literal and same-dataset row relationships use their existing options revisions and already-locked readers. Cross-dataset form drafts use only the primary source row-state revision: target and child choices must be loaded and checked separately before assessment. No target lock or availability claim during draft storage. Failure to load context does not erase a readable checkpoint.' },
  WorkbenchDraftRecord: { type: 'object', required: ['schemaVersion', 'jobId', 'kind', 'owner', 'version', 'updatedAt', 'contextRevision', 'data', 'requestId', 'requestSha256', 'action'], properties: {
    schemaVersion: { const: 'sodpub-workbench-draft-1' }, jobId: uuid, kind: { enum: [...WORKBENCH_DRAFT_KINDS] }, owner: { $ref: '#/components/schemas/WorkbenchDraftOwner' },
    version: uuid, updatedAt: { type: 'string', format: 'date-time' }, contextRevision: nullableHash, data: { oneOf: [...data.oneOf, { type: 'null' }] },
    requestId: uuid, requestSha256: hash, action: { enum: ['save', 'delete'] }, verifiedActor: { $ref: '#/components/schemas/VerifiedActor' }
  }, description: 'Latest mutable checkpoint only, not version history or a review receipt. Delete retains a new tombstone with null data/context and latest request intent. Personal records retain the saving/deleting account observation.' },
  WorkbenchDraftObservation: { type: 'object', required: ['schemaVersion', 'jobId', 'kind', 'owner', 'revision', 'record', 'context', 'current', 'limits'], properties: {
    schemaVersion: { const: 'sodpub-workbench-draft-observation-1' }, jobId: uuid, kind: { enum: [...WORKBENCH_DRAFT_KINDS] }, owner: { $ref: '#/components/schemas/WorkbenchDraftOwner' },
    revision: { ...hash, description: 'Opaque comparison token binding the stored record AND current source context. Quote as If-Match. It is not a file checksum, signature or global event sequence.' },
    record: { oneOf: [{ $ref: '#/components/schemas/WorkbenchDraftRecord' }, { type: 'null' }] }, context: { $ref: '#/components/schemas/WorkbenchDraftContext' }, current: { type: 'boolean', description: 'Saved data matches the currently available and editable source. No approval implied.' },
    reused: { type: 'boolean', description: 'Exact latest request intent reconciled without another write. Older request IDs are not a permanent idempotency registry.' },
    auditRecorded: { type: 'boolean', description: 'Whether this write also recorded its separate audit observation; draft data values are omitted from that event. Reconciliation does not recreate a missing event.' },
    limits: { type: 'object', properties: Object.fromEntries(Object.entries(WORKBENCH_DRAFT_LIMITS).map(([key, value]) => [key, { type: 'integer', const: value }])) }
  }, description: 'Steward/admin access. GET never creates a record. Storage is outside scientific output, ZIPs and portal payloads. Saved data remains downloadable after context changes, with restoration blocked until compatible.' }
};

export function workbenchDraftRequest(method: string) {
  return { required: true, content: { 'application/json': { schema: {
    type: 'object', required: method === 'PUT' ? ['requestId', 'contextRevision', 'data'] : ['requestId'], properties: {
      requestId: { ...uuid, description: 'New intent ID. An exact replay of the latest saved/deleted request is returned without mutation, even with its earlier If-Match. Changed intent under that latest ID is a conflict. No automatic retry.' },
      ...(method === 'PUT' ? { contextRevision: { ...hash, description: 'Exact current context revision displayed by the editor. Must match the server source and its editable stage.' }, data: { ...data, description: 'Payload must match the path kind. Compact UTF-8 JSON data is limited to 1 MiB; an unfinished checkpoint is not applied to job artifacts.' } } : {})
    }
  } } } };
}
