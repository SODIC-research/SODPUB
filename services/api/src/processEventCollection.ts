import { createHash } from 'node:crypto';
import { canonicalProcessEventSelection, isProcessEventSelection, isProcessEventCollection, PROCESS_EVENT_COLLECTION_LIMITS as limits, PROCESS_EVENT_SEMANTICS,
  type ProcessEventSelection, type ProcessEventCollection, type ProcessCaseSummary, type ProjectedProcessEvent } from '@sodpub/core';
import { AuditLedgerError } from './auditLedger.js';
import type { ProcessEventExportFormat } from '@sodpub/core';
import { serializeProcessEventXes } from './processEventXes.js';
import { captureProcessAuditSnapshot, createProcessCaseAtSnapshot, type AuditReader } from './processEventLog.js';

const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');
const tooLarge = () => new AuditLedgerError('invalid_input', 'The complete selection exceeds the collection limit (50 cases, 20000 total events, 10000 per case, 64 MiB selected source records or 16 MiB output). No partial collection was exported.', 413);
export function parseProcessCollectionRequest(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Buffer.byteLength(JSON.stringify(value)) > limits.requestBytes) throw new AuditLedgerError('invalid_input', 'Provide a bounded explicit process collection request.', 400);
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some(key => !['caseIds', 'storeId', 'through', 'headSha256', 'format'].includes(key)) || body.format !== undefined && (typeof body.format !== 'string' || !['json', 'csv', 'xes'].includes(body.format))) throw new AuditLedgerError('invalid_input', 'Use caseIds, storeId, through, headSha256 and optional format=json, csv or xes.', 400);
  const selection = { caseIds: body.caseIds, storeId: body.storeId, through: body.through, headSha256: body.headSha256 };
  if (!isProcessEventSelection(selection)) throw new AuditLedgerError('invalid_input', 'Select 2-50 distinct lowercase case UUIDs in ascending order and pin the exact store/head/hash.', 400);
  return { selection, format: (body.format ?? 'json') as ProcessEventExportFormat };
}
export async function createProcessEventCollection(audit: AuditReader, selection: ProcessEventSelection, signal?: AbortSignal): Promise<ProcessEventCollection> {
  if (!isProcessEventSelection(selection)) throw new AuditLedgerError('invalid_input', 'Invalid process collection selection.', 400);
  signal?.throwIfAborted();
  const snapshot = await captureProcessAuditSnapshot(audit, selection.through, { storeId: selection.storeId, headSha256: selection.headSha256 });
  const source = { ...snapshot, selectedRecordCount: 0, selectedRecordBytes: 0 }, cases: ProcessCaseSummary[] = [], events: ProjectedProcessEvent[] = [];
  for (const caseId of selection.caseIds) {
    signal?.throwIfAborted();
    const log = await createProcessCaseAtSnapshot(audit, caseId, snapshot, {
      events: limits.events - source.selectedRecordCount, sourceBytes: limits.sourceBytes - source.selectedRecordBytes, signal, exceeded: tooLarge
    });
    source.selectedRecordCount += log.source.selectedRecordCount; source.selectedRecordBytes += log.source.selectedRecordBytes;
    cases.push({ caseId, eventCount: log.events.length, selectedRecordBytes: log.source.selectedRecordBytes, timestampRegressions: log.observations.timestampRegressions,
      firstEventSequence: log.events[0]?.auditSequence ?? null, lastEventSequence: log.events.at(-1)?.auditSequence ?? null });
    events.push(...log.events);
  }
  events.sort((a, b) => a.auditSequence - b.auditSequence);
  const activities = new Map<string, number>(); let regressions = 0, previous: number | undefined;
  for (const event of events) {
    const time = Date.parse(event.recordedAt); if (previous !== undefined && time < previous) regressions++;
    previous = time; activities.set(event.activity, (activities.get(event.activity) ?? 0) + 1);
  }
  // New appends are permitted. The selected immutable store/head must still be checked and available.
  await captureProcessAuditSnapshot(audit, selection.through, snapshot); signal?.throwIfAborted();
  const collection: ProcessEventCollection = { schemaVersion: 'sodpub-process-event-collection-1', selection: { ...selection, caseIds: [...selection.caseIds] },
    selectionSha256: sha256(canonicalProcessEventSelection(selection)), source,
    semantics: { ...PROCESS_EVENT_SEMANTICS, selection: 'explicit-cases-one-retained-head', caseExistence: 'not-assessed' }, cases,
    observations: { eventCount: events.length, emptyCases: cases.filter(row => row.eventCount === 0).length, timestampRegressionsAcrossSelection: regressions,
      distinctActivities: [...activities].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([activity, count]) => ({ activity, count })) }, events };
  if (!isProcessEventCollection(collection)) throw new AuditLedgerError('journal_invalid', 'Projected collection does not match its checked selected records.');
  return collection;
}
const quote = (value: string | number | null | undefined) => `"${String(value ?? '').replaceAll('"', '""')}"`;
export function serializeProcessEventCollection(log: ProcessEventCollection, format: ProcessEventExportFormat) {
  if (format === 'xes') return serializeProcessEventXes(log, limits.outputBytes);
  const columns = ['case_id', 'activity', 'recorded_at', 'event_id', 'audit_sequence', 'audit_record_sha256', 'operation', 'control_action', 'review_origin', 'source_timestamp', 'execution_attempt', 'intent_epoch', 'coordinator',
    'source_store_id', 'source_head_sequence', 'source_head_sha256', 'log_schema', 'timestamp_semantics', 'event_semantics', 'selection_sha256', 'selected_case_count'];
  const body = format === 'json' ? JSON.stringify(log, null, 2) + '\n' : [columns.map(quote).join(','), ...log.events.map(event => [event.caseId, event.activity, event.recordedAt, event.eventId,
    event.auditSequence, event.auditSha256, event.operation, event.action, event.reviewOrigin, event.sourceTimestamp, event.executionAttempt, event.intentEpoch, event.coordinator,
    log.source.storeId, log.source.headSequence, log.source.headSha256, log.schemaVersion, log.semantics.timestamp, log.semantics.lifecycle, log.selectionSha256, log.selection.caseIds.length].map(quote).join(','))].join('\r\n') + '\r\n';
  if (Buffer.byteLength(body, 'utf8') > limits.outputBytes) throw tooLarge();
  return { body, sha256: sha256(body), contentType: format === 'json' ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8',
    filename: `sodpub-process-collection-${log.selectionSha256}-head-${log.source.headSequence}.${format}` };
}
