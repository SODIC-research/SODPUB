import { createHash } from 'node:crypto';
import { isProcessAuditSnapshot, isProcessEventCollection, isProjectedProcessEvent, processCaseUuid, PROCESS_EVENT_SEMANTICS,
  PROCESS_EVENT_XES_SCHEMA, PROCESS_EVENT_COLLECTION_LIMITS as limits, type ProcessEventCollection, type ProjectedProcessEvent } from '@sodpub/core';
import { AuditLedgerError } from './auditLedger.js';
import type { ProcessEventLog } from './processEventLog.js';

const invalid = () => new AuditLedgerError('journal_invalid', 'The checked process observation is inconsistent; no XES was exported.');
const representation = () => new AuditLedgerError('invalid_input', 'A retained value cannot be represented losslessly in XML 1.0. Use JSON to preserve the original observation.', 422);
/** Attribute normalization must not change tabs, newlines or carriage returns.
 * Invalid XML characters (including lone UTF-16 surrogates) refuse the whole log. */
function xml(value: string | number | boolean) {
  const text = String(value);
  for (const character of text) {
    const point = character.codePointAt(0)!;
    if (!(point === 9 || point === 10 || point === 13 || point >= 0x20 && point <= 0xd7ff || point >= 0xe000 && point <= 0xfffd || point >= 0x10000 && point <= 0x10ffff)) throw representation();
  }
  return text.replace(/[&<>"'\t\n\r]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;', '\t': '&#x9;', '\n': '&#xA;', '\r': '&#xD;' })[character]!);
}
function date(value: string) {
  const normalized = new Date(value).toISOString();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(normalized) || normalized.startsWith('0000-')) throw representation();
  return normalized;
}
/** XES is a projection of checked retained observations, never inferred activity
 * intervals. The caller obtains source records through the existing audit reader. */
export function serializeProcessEventXes(log: ProcessEventLog | ProcessEventCollection, maximumBytes: number) {
  const collection = log.schemaVersion === 'sodpub-process-event-collection-1';
  if (collection && !isProcessEventCollection(log) || !collection && log.schemaVersion !== 'sodpub-process-event-log-1'
    || !isProcessAuditSnapshot(log.source) || !Array.isArray(log.events) || log.source.selectedRecordCount !== log.events.length
    || !Number.isSafeInteger(log.source.selectedRecordBytes) || log.source.selectedRecordBytes < 0 || log.source.selectedRecordBytes > limits.sourceBytes
    || (log.events.length === 0) !== (log.source.selectedRecordBytes === 0)
    || Object.entries(PROCESS_EVENT_SEMANTICS).some(([key, expected]) => (log.semantics as unknown as Record<string, unknown>)[key] !== expected)
    || !Number.isSafeInteger(maximumBytes) || maximumBytes < 1 || maximumBytes > limits.outputBytes) throw invalid();
  const caseIds = collection ? log.selection.caseIds : [log.caseId];
  if (!caseIds.every(processCaseUuid) || caseIds.length > limits.cases || log.events.length > (collection ? limits.events : limits.eventsPerCase)) throw invalid();
  const traces = new Map(caseIds.map(caseId => [caseId, { events: [] as ProjectedProcessEvent[], regressions: 0, previous: undefined as number | undefined }]));
  const ids = new Set<string>(), activities = new Map<string, number>(); let sequence = 0;
  for (const event of log.events) {
    if (!isProjectedProcessEvent(event) || !traces.has(event.caseId) || ids.has(event.eventId) || event.auditSequence <= sequence || event.auditSequence > log.source.headSequence) throw invalid();
    const trace = traces.get(event.caseId)!, time = Date.parse(event.recordedAt);
    if (trace.previous !== undefined && time < trace.previous) trace.regressions++;
    trace.previous = time; trace.events.push(event);
    if (trace.events.length > limits.eventsPerCase) throw invalid();
    ids.add(event.eventId); sequence = event.auditSequence; activities.set(event.activity, (activities.get(event.activity) ?? 0) + 1);
  }
  if (!collection) {
    const observed = log.observations, seen = new Set<string>();
    if (observed.eventCount !== log.events.length || observed.timestampRegressions !== traces.get(log.caseId)!.regressions
      || observed.distinctActivities.length !== activities.size || observed.distinctActivities.some(row => {
        if (seen.has(row.activity) || activities.get(row.activity) !== row.count) return true;
        seen.add(row.activity); return false;
      })) throw invalid();
  }
  let bytes = 0; const chunks: string[] = [];
  const line = (text: string) => {
    const chunk = text + '\n'; bytes += Buffer.byteLength(chunk, 'utf8');
    if (bytes > maximumBytes) throw new AuditLedgerError('invalid_input', 'The complete XES exceeds its output limit. Select fewer cases or use another format; no partial log was exported.', 413);
    chunks.push(chunk);
  };
  const attr = (indent: string, type: 'string' | 'date' | 'int' | 'boolean', key: string, value: string | number | boolean) => line(`${indent}<${type} key="${key}" value="${xml(value)}"/>`);
  line('<?xml version="1.0" encoding="UTF-8"?>');
  // The public IEEE-2016 XSD uses no target namespace and requires classifier scope.
  line('<log xes.version="2.0" xes.features="">');
  line('  <extension name="Concept" prefix="concept" uri="http://www.xes-standard.org/concept.xesext"/>');
  line('  <extension name="Time" prefix="time" uri="http://www.xes-standard.org/time.xesext"/>');
  line('  <classifier name="Activity" scope="event" keys="concept:name"/>');
  attr('  ', 'string', 'concept:name', 'SODPUB retained audit observations');
  attr('  ', 'string', 'sodpub.adapter_schema', PROCESS_EVENT_XES_SCHEMA);
  attr('  ', 'string', 'sodpub.source_schema', log.schemaVersion);
  attr('  ', 'string', 'sodpub.store_id', log.source.storeId);
  attr('  ', 'int', 'sodpub.head_sequence', log.source.headSequence);
  attr('  ', 'boolean', 'sodpub.empty_head', log.source.headSequence === 0);
  if (log.source.headSha256 !== null) attr('  ', 'string', 'sodpub.head_sha256', log.source.headSha256);
  if (collection) attr('  ', 'string', 'sodpub.selection_sha256', log.selectionSha256);
  attr('  ', 'int', 'sodpub.selected_case_count', caseIds.length);
  attr('  ', 'int', 'sodpub.selected_record_count', log.source.selectedRecordCount);
  attr('  ', 'int', 'sodpub.selected_record_bytes', log.source.selectedRecordBytes);
  for (const [key, value] of Object.entries(PROCESS_EVENT_SEMANTICS)) attr('  ', typeof value === 'boolean' ? 'boolean' : 'string', 'sodpub.' + key, value);
  attr('  ', 'string', 'sodpub.trace_order', 'explicit-case-order; events-within-trace-in-audit-sequence');
  attr('  ', 'string', 'sodpub.case_existence', 'not-assessed');
  for (const caseId of caseIds) {
    const trace = traces.get(caseId)!;
    line('  <trace>'); attr('    ', 'string', 'concept:name', caseId);
    attr('    ', 'int', 'sodpub.event_count', trace.events.length);
    attr('    ', 'boolean', 'sodpub.empty_case', trace.events.length === 0);
    attr('    ', 'int', 'sodpub.timestamp_regressions', trace.regressions);
    for (const event of trace.events) {
      line('    <event>');
      attr('      ', 'string', 'concept:name', event.activity);
      attr('      ', 'date', 'time:timestamp', date(event.recordedAt));
      attr('      ', 'string', 'sodpub.recorded_at', event.recordedAt);
      attr('      ', 'string', 'sodpub.event_id', event.eventId);
      attr('      ', 'int', 'sodpub.audit_sequence', event.auditSequence);
      attr('      ', 'string', 'sodpub.audit_sha256', event.auditSha256);
      if (event.sourceTimestamp !== undefined) {
        const sourceTime = date(event.sourceTimestamp);
        if (sourceTime !== event.sourceTimestamp) throw representation();
        attr('      ', 'date', 'sodpub.source_timestamp', event.sourceTimestamp);
      }
      if (event.executionAttempt !== undefined) attr('      ', 'int', 'sodpub.execution_attempt', event.executionAttempt);
      if (event.intentEpoch !== undefined) attr('      ', 'string', 'sodpub.intent_epoch', event.intentEpoch);
      if (event.operation !== undefined) attr('      ', 'string', 'sodpub.operation', event.operation);
      if (event.action !== undefined) attr('      ', 'string', 'sodpub.control_action', event.action);
      if (event.reviewOrigin !== undefined) attr('      ', 'string', 'sodpub.review_origin', event.reviewOrigin);
      if (event.coordinator !== undefined) attr('      ', 'string', 'sodpub.coordinator', event.coordinator);
      line('    </event>');
    }
    line('  </trace>');
  }
  line('</log>');
  const body = chunks.join('');
  return { body, sha256: createHash('sha256').update(body, 'utf8').digest('hex'), contentType: 'application/xml; charset=utf-8',
    filename: collection ? `sodpub-process-collection-${log.selectionSha256}-head-${log.source.headSequence}.xes`
      : `sodpub-process-${log.caseId}-store-${log.source.storeId}-head-${log.source.headSequence}.xes` };
}
