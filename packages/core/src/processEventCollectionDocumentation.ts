import { PROCESS_EVENT_COLLECTION_LIMITS as limits, PROCESS_EVENT_SEMANTICS } from './processEventCollections.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, nullableHash = { oneOf: [hash, { type: 'null' }] };
const uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const sequence = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
const sourceProperties = { storeId: uuid, headSequence: sequence, headSha256: nullableHash };
const selectionProperties = {
  caseIds: { type: 'array', minItems: 2, maxItems: limits.cases, uniqueItems: true, items: uuid, description: 'Explicit distinct lowercase UUIDs, strictly ascending. No inferred all-jobs scope, non-job labels or reconstructed cases.' },
  storeId: uuid, through: sequence, headSha256: { ...nullableHash, description: 'Exact retained hash at through; null only for sequence zero. New appends after this fixed head are excluded.' }
};
const requiredSelection = ['caseIds', 'storeId', 'through', 'headSha256'];
export const processEventCollectionRequest = () => ({ required: true, content: { 'application/json': { schema: {
  type: 'object', additionalProperties: false, required: requiredSelection,
  properties: { ...selectionProperties, format: { enum: ['json', 'csv', 'xes'], default: 'json' } },
  description: 'Read-only export request, at most 8 KiB. Pin one explicit case selection and one observed store/head/hash. No audit/domain mutation or retained server export. Auditor or higher; one collection export at a time per API instance. Conflict is not automatically retried.'
} } } });
export const processEventXesContent = { schema: { type: 'string', description: 'sodpub-process-xes-1: bounded XES 2.0 XML projection of checked retained audit observations. One trace per explicitly selected case, including empty cases; original audit sequence within each trace. concept:name preserves case/activity; time:timestamp is normalized UTC local audit-retention time, not a measured business-task occurrence/duration. Custom sodpub.* attributes preserve exact original recordedAt, global sequence, event/source hashes and bounded observed context. No lifecycle pairs, actors, complete-history or certified-conformance claim. Invalid XML text refuses the whole export with 422; output expansion can exceed the existing 8 MiB single-case/16 MiB collection limit and returns 413. Browser checks exact bytes/headers, not XES schema or downstream ingestion.' } };
export const processEventCollectionContent = {
  'application/xml': processEventXesContent,
  'application/json': { schema: { $ref: '#/components/schemas/ProcessEventCollection' } },
  'text/csv': { schema: { type: 'string', description: 'Complete selected event projection, quoted UTF-8/CRLF, global retained sequence order. Source store/head/hash, collection schema and selection SHA are repeated on every event row. Cases with no events have no row; an all-empty selection has only the header. Use JSON to preserve the full explicit selected-case inventory. At most 16 MiB; no partial collection.' } }
};
export const processEventCollectionSchemas = {
  ProcessEventSelection: { type: 'object', additionalProperties: false, required: requiredSelection, properties: selectionProperties },
  ProjectedProcessEvent: { type: 'object', additionalProperties: false, required: ['caseId', 'activity', 'recordedAt', 'eventId', 'auditSequence', 'auditSha256'], properties: {
    caseId: uuid, activity: { type: 'string', minLength: 1, maxLength: 2000 }, recordedAt: { type: 'string', format: 'date-time' }, eventId: uuid,
    auditSequence: { ...sequence, minimum: 1 }, auditSha256: hash, operation: { enum: ['prepare', 'complete'] }, action: { enum: ['pause', 'cancel', 'resume'] },
    reviewOrigin: { enum: ['automatic', 'submitted', 'unspecified'] }, sourceTimestamp: { type: 'string', format: 'date-time' }, executionAttempt: { type: 'integer', minimum: 1, maximum: 10000 }, intentEpoch: hash, coordinator: { enum: ['local', 'zeebe'] }
  }, description: 'A bounded event-kind audit projection only. auditSha256 references the original complete retained audit record, whose body is omitted. No inferred lifecycle interval, actor, raw payload, reviewer effort, business-history completeness or independent broker attestation.' },
  ProcessEventCollection: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'selection', 'selectionSha256', 'source', 'semantics', 'cases', 'observations', 'events'], properties: {
    schemaVersion: { const: 'sodpub-process-event-collection-1' }, selection: { $ref: '#/components/schemas/ProcessEventSelection' }, selectionSha256: hash,
    source: { type: 'object', additionalProperties: false, required: [...Object.keys(sourceProperties), 'selectedRecordCount', 'selectedRecordBytes'], properties: {
      ...sourceProperties, selectedRecordCount: { type: 'integer', minimum: 0, maximum: limits.events }, selectedRecordBytes: { type: 'integer', minimum: 0, maximum: limits.sourceBytes }
    } },
    semantics: { type: 'object', additionalProperties: false, required: [...Object.keys(PROCESS_EVENT_SEMANTICS), 'selection', 'caseExistence'], properties: {
      ...Object.fromEntries(Object.entries(PROCESS_EVENT_SEMANTICS).map(([key, value]) => [key, { const: value }])),
      selection: { const: 'explicit-cases-one-retained-head' }, caseExistence: { const: 'not-assessed' }
    } },
    cases: { type: 'array', minItems: 2, maxItems: limits.cases, items: { type: 'object', additionalProperties: false,
      required: ['caseId', 'eventCount', 'selectedRecordBytes', 'timestampRegressions', 'firstEventSequence', 'lastEventSequence'], properties: {
        caseId: uuid, eventCount: { type: 'integer', minimum: 0, maximum: limits.eventsPerCase }, selectedRecordBytes: { type: 'integer', minimum: 0, maximum: limits.sourceBytes },
        timestampRegressions: { type: 'integer', minimum: 0, maximum: limits.eventsPerCase }, firstEventSequence: { oneOf: [{ ...sequence, minimum: 1 }, { type: 'null' }] }, lastEventSequence: { oneOf: [{ ...sequence, minimum: 1 }, { type: 'null' }] }
      } }, description: 'Exactly the explicit selection in ascending UUID order, including zero-event cases. Null sequence bounds for empty cases. Absence of retained events does not prove absence of activity or existence/nonexistence of the requested dataset.' },
    observations: { type: 'object', additionalProperties: false, required: ['eventCount', 'emptyCases', 'timestampRegressionsAcrossSelection', 'distinctActivities'], properties: {
      eventCount: { type: 'integer', minimum: 0, maximum: limits.events }, emptyCases: { type: 'integer', minimum: 0, maximum: limits.cases }, timestampRegressionsAcrossSelection: { type: 'integer', minimum: 0, maximum: limits.events },
      distinctActivities: { type: 'array', maxItems: limits.events, items: { type: 'object', additionalProperties: false, required: ['activity', 'count'], properties: { activity: { type: 'string', minLength: 1, maxLength: 2000 }, count: { type: 'integer', minimum: 1, maximum: limits.events } } } }
    } }, events: { type: 'array', maxItems: limits.events, items: { $ref: '#/components/schemas/ProjectedProcessEvent' } }
  }, description: 'At most 50 explicit cases, 20000 events total, 10000 per case, 64 MiB selected source records and 16 MiB output. Verify one anchor and every selected immutable record; recheck the pinned source before serialization. Events are strictly increasing by original audit sequence across cases. Counts are descriptive observations. selectionSha256 is SHA-256 of UTF-8 JSON.stringify([storeId, through, headSha256, caseIds]); no fresh export timestamp is inserted, preserving repeatable bytes for a fixed unchanged source prefix. Not a portable replica of original payloads or an empirical result.' }
};
