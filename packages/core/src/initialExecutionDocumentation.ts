import { INITIAL_EXECUTION_FILTERS, INITIAL_EXECUTION_PHASES, INITIAL_EXECUTION_MONITOR_LIMITS as limits } from './initialExecutionMonitoring.js';
import { JOB_MANIFEST_STATUSES } from './jobManifest.js';
import { SODPUB_ZEEBE_STEPS } from './workflowExecution.js';

const uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const nullableUuid = { oneOf: [uuid, { type: 'null' }] };
const nullableTime = { type: ['string', 'null'], format: 'date-time' };
const count = { type: 'integer', minimum: 0, maximum: limits.jobs };
const preview = { oneOf: [{ type: 'object', additionalProperties: false, required: ['text', 'truncated'], properties: {
  text: { type: 'string', maxLength: limits.previewUnits, description: 'At most 160 UTF-16 units; display only. Never a path, identifier or full recovery value.' }, truncated: { type: 'boolean' }
} }, { type: 'null' }] };

export const initialExecutionSchemas = {
  InitialExecutionRow: { type: 'object', additionalProperties: false,
    required: ['jobId', 'title', 'fileName', 'createdAt', 'managed', 'phase', 'manifestStatus', 'operation', 'engine', 'protocol', 'attempt', 'progress', 'task', 'active', 'queuePosition', 'waitingForBroker', 'implementationCurrent', 'issue', 'updatedAt', 'journalObservedAt'],
    properties: {
      jobId: uuid, title: preview, fileName: preview, createdAt: nullableTime,
      managed: { type: ['boolean', 'null'], description: 'True: valid journal observed. False: no journal at the last owned read (legacy). Null: execution is not established. A previously observed managed journal never becomes a healthy legacy row after a read failure.' },
      phase: { enum: [...INITIAL_EXECUTION_PHASES], description: 'Retained initial processing phase. completed concerns the first package, not publication approval, broker termination or current editable artifacts.' },
      manifestStatus: { enum: [...JOB_MANIFEST_STATUSES, null], description: 'Last structurally valid root manifest status; separate from execution phase.' },
      operation: { enum: ['prepare', 'complete', null] }, engine: { enum: ['local', 'zeebe', 'legacy', 'unknown'] },
      protocol: { enum: ['sodpub-zeebe-1', 'sodpub-zeebe-2', null] }, attempt: { type: ['integer', 'null'], minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
      progress: { oneOf: [{ type: 'object', additionalProperties: false, required: ['step', 'status', 'timestamp'], properties: {
        step: { type: 'string', maxLength: limits.progressUnits }, status: { enum: ['started', 'completed', 'failed'] }, timestamp: { type: 'string', format: 'date-time' }
      } }, { type: 'null' }] },
      task: { oneOf: [{ type: 'object', additionalProperties: false, required: ['name', 'resultReady'], properties: {
        name: { enum: [...SODPUB_ZEEBE_STEPS] }, resultReady: { type: 'boolean', description: 'API retained the bound task result receipt. Not broker acknowledgement or instance termination.' }
      } }, { type: 'null' }], description: 'Most recently bound v2 task. Null for local, legacy and v1 work.' },
      active: { type: 'boolean', description: 'Currently assigned this API process execution slot. Not CPU utilization or distributed liveness.' },
      queuePosition: { type: ['integer', 'null'], minimum: 1, maximum: limits.jobs, description: 'One-based position in this API process queue, or null. Not an ETA or broker queue position.' },
      waitingForBroker: { type: 'boolean', description: 'Retained Zeebe phase is queued and this API has no dispatch ticket. Does not establish broker connectivity or prove a specific message is pending.' },
      implementationCurrent: { type: ['boolean', 'null'], description: 'Retained journal fingerprint equals this API runtime. Historical completion remains historical on mismatch; unfinished replay is not authorized by this view.' },
      issue: { enum: ['none', 'manifest-unavailable', 'execution-unavailable', 'unsafe-storage'], description: 'Owner projection/recovery issue; a valid historical phase may coexist with an unavailable current observation. No raw error, file path or payload.' },
      updatedAt: nullableTime, journalObservedAt: nullableTime
    }, description: 'Bounded read-only projection from the owning API. Journal reads and committed writes update the cache. It does not rehash artifacts or authorize retry, resume, pause, review or publication.' },
  InitialExecutionPage: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'source', 'observedAt', 'inventoryObservedAt', 'accepting', 'retained', 'selection', 'counts', 'items', 'hasMore', 'nextBefore'],
    properties: {
      schemaVersion: { const: 'sodpub-initial-execution-page-1' }, source: { const: 'api-owned-cache' }, observedAt: { type: 'string', format: 'date-time' }, inventoryObservedAt: { type: 'string', format: 'date-time' },
      accepting: { type: 'boolean' }, retained: count,
      selection: { type: 'object', additionalProperties: false, required: ['jobId', 'filter', 'before', 'total', 'matching'], properties: {
        jobId: nullableUuid, filter: { enum: [...INITIAL_EXECUTION_FILTERS] }, before: nullableUuid, total: count, matching: count
      }, description: 'Echoed exact scope/filter/cursor. total and counts cover the whole selected job scope before filter and page. matching is total for all, otherwise the corresponding processing, awaitingReview or attention counter.' },
      counts: { type: 'object', additionalProperties: false, required: ['processing', 'awaitingReview', 'paused', 'failed', 'attention', 'unavailable', 'legacy', 'implementationChanged'], properties: {
        processing: count, awaitingReview: count, paused: count, failed: count, attention: count, unavailable: count, legacy: count, implementationChanged: count
      }, description: 'Counters may overlap. Processing: queued/executing journals. Review includes valid legacy manifests. Attention: any issue, failed/paused journal, unfinished code mismatch, or legacy preparing/running/failed/paused manifest; count each job once. Unavailable: any row issue. Code mismatch excludes completed/cancelled history.' },
      items: { type: 'array', maxItems: limits.page, items: { $ref: '#/components/schemas/InitialExecutionRow' } }, hasMore: { type: 'boolean' }, nextBefore: nullableUuid
    }, description: 'At most 50 rows and 512 KiB. Unknown creation dates sort first, then date descending and UUID ascending. Exclusive cursor is the last returned jobId when hasMore; it must exist in the selected scope even if its phase changed. Each page is a fresh cache observation, not a frozen snapshot. A complete inventory cannot be established above 10,000 UUID entries or after discovery failure: return 503, never an apparently complete partial/empty page. Out-of-process changes are not watched.' }
};
