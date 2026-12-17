/** Browser-safe projection and explicit multi-case export contract. No audit payloads or actors. */
export const PROCESS_EVENT_EXPORT_FORMATS = { json: 'application/json', csv: 'text/csv', xes: 'application/xml' } as const;
export type ProcessEventExportFormat = keyof typeof PROCESS_EVENT_EXPORT_FORMATS;
export const PROCESS_EVENT_XES_SCHEMA = 'sodpub-process-xes-1' as const;
export const PROCESS_EVENT_COLLECTION_LIMITS = { cases: 50, events: 20000, eventsPerCase: 10000, sourceBytes: 64 * 1024 * 1024, outputBytes: 16 * 1024 * 1024, requestBytes: 8192 } as const;
export type ProcessAuditSnapshot = { storeId: string; headSequence: number; headSha256: string | null };
export type ProcessEventSelection = { caseIds: string[]; storeId: string; through: number; headSha256: string | null };
export type ProjectedProcessEvent = {
  caseId: string; activity: string; recordedAt: string; eventId: string; auditSequence: number; auditSha256: string;
  operation?: 'prepare' | 'complete'; action?: 'pause' | 'cancel' | 'resume'; reviewOrigin?: 'automatic' | 'submitted' | 'unspecified';
  sourceTimestamp?: string; executionAttempt?: number; intentEpoch?: string; coordinator?: 'local' | 'zeebe';
};
export const PROCESS_EVENT_SEMANTICS = { timestamp: 'local-audit-retention-time', order: 'audit-sequence', lifecycle: 'point-observations', activities: 'exact-audit-event-types',
  payloadPolicy: 'bounded-context-only', actors: 'omitted', completeBusinessHistory: false } as const;
export type ProcessCaseSummary = { caseId: string; eventCount: number; selectedRecordBytes: number; timestampRegressions: number; firstEventSequence: number | null; lastEventSequence: number | null };
export type ProcessEventCollection = {
  schemaVersion: 'sodpub-process-event-collection-1'; selection: ProcessEventSelection; selectionSha256: string;
  source: ProcessAuditSnapshot & { selectedRecordCount: number; selectedRecordBytes: number };
  semantics: typeof PROCESS_EVENT_SEMANTICS & { selection: 'explicit-cases-one-retained-head'; caseExistence: 'not-assessed' };
  cases: ProcessCaseSummary[];
  observations: { eventCount: number; emptyCases: number; timestampRegressionsAcrossSelection: number; distinctActivities: Array<{ activity: string; count: number }> };
  events: ProjectedProcessEvent[];
};
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const exact = (value: object, keys: string[]) => Object.keys(value).length === keys.length && Object.keys(value).every(key => keys.includes(key));
export const processCaseUuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const hash = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const integer = (value: unknown, maximum = Number.MAX_SAFE_INTEGER): value is number => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= maximum;
const timestamp = (value: unknown) => typeof value === 'string' && value.length <= 64 && Number.isFinite(Date.parse(value));
export function isProcessAuditSnapshot(value: unknown): value is ProcessAuditSnapshot {
  if (!record(value)) return false;
  return processCaseUuid(value.storeId) && integer(value.headSequence) && (value.headSequence === 0 ? value.headSha256 === null : hash(value.headSha256));
}
export function isProcessEventSelection(value: unknown): value is ProcessEventSelection {
  if (!record(value) || !exact(value, ['caseIds', 'storeId', 'through', 'headSha256']) || !Array.isArray(value.caseIds)
    || value.caseIds.length < 2 || value.caseIds.length > PROCESS_EVENT_COLLECTION_LIMITS.cases || !value.caseIds.every(processCaseUuid)
    || value.caseIds.some((id, index, caseIds) => index > 0 && String(caseIds[index - 1]) >= String(id))) return false;
  return isProcessAuditSnapshot({ storeId: value.storeId, headSequence: value.through, headSha256: value.headSha256 });
}
/** Exact JSON bytes used by both API and browser for the selection digest. IDs must already be canonical. */
export const canonicalProcessEventSelection = (selection: ProcessEventSelection) => JSON.stringify([selection.storeId, selection.through, selection.headSha256, selection.caseIds]);
export function isProjectedProcessEvent(value: unknown): value is ProjectedProcessEvent {
  if (!record(value) || Object.keys(value).some(key => !['caseId', 'activity', 'recordedAt', 'eventId', 'auditSequence', 'auditSha256', 'operation', 'action', 'reviewOrigin', 'sourceTimestamp', 'executionAttempt', 'intentEpoch', 'coordinator'].includes(key))) return false;
  return processCaseUuid(value.caseId) && processCaseUuid(value.eventId) && typeof value.activity === 'string' && value.activity.length > 0 && value.activity.length <= 2000
    && timestamp(value.recordedAt) && integer(value.auditSequence) && value.auditSequence > 0 && hash(value.auditSha256)
    && (value.operation === undefined || typeof value.operation === 'string' && ['prepare', 'complete'].includes(value.operation))
    && (value.action === undefined || typeof value.action === 'string' && ['pause', 'cancel', 'resume'].includes(value.action))
    && (value.reviewOrigin === undefined || typeof value.reviewOrigin === 'string' && ['automatic', 'submitted', 'unspecified'].includes(value.reviewOrigin))
    && (value.sourceTimestamp === undefined || typeof value.sourceTimestamp === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.sourceTimestamp) && timestamp(value.sourceTimestamp))
    && (value.executionAttempt === undefined || integer(value.executionAttempt, 10000) && value.executionAttempt > 0)
    && (value.intentEpoch === undefined || hash(value.intentEpoch)) && (value.coordinator === undefined || typeof value.coordinator === 'string' && ['local', 'zeebe'].includes(value.coordinator));
}
/** Validate complete selected-case counts/order without treating projected hashes as independent source proof. */
export function isProcessEventCollection(value: unknown): value is ProcessEventCollection {
  if (!record(value) || !exact(value, ['schemaVersion', 'selection', 'selectionSha256', 'source', 'semantics', 'cases', 'observations', 'events'])) return false;
  const log = value as ProcessEventCollection, limits = PROCESS_EVENT_COLLECTION_LIMITS;
  if (log.schemaVersion !== 'sodpub-process-event-collection-1' || !isProcessEventSelection(log.selection) || !hash(log.selectionSha256)
    || !record(log.source) || !exact(log.source, ['storeId', 'headSequence', 'headSha256', 'selectedRecordCount', 'selectedRecordBytes']) || !isProcessAuditSnapshot(log.source)
    || log.source.storeId !== log.selection.storeId || log.source.headSequence !== log.selection.through || log.source.headSha256 !== log.selection.headSha256
    || !integer(log.source.selectedRecordCount, limits.events) || !integer(log.source.selectedRecordBytes, limits.sourceBytes)
    || !record(log.semantics) || !exact(log.semantics, [...Object.keys(PROCESS_EVENT_SEMANTICS), 'selection', 'caseExistence'])
    || Object.entries(PROCESS_EVENT_SEMANTICS).some(([key, expected]) => (log.semantics as Record<string, unknown>)[key] !== expected)
    || log.semantics.selection !== 'explicit-cases-one-retained-head' || log.semantics.caseExistence !== 'not-assessed'
    || !Array.isArray(log.cases) || log.cases.length !== log.selection.caseIds.length || !Array.isArray(log.events) || log.events.length > limits.events
    || log.source.selectedRecordCount !== log.events.length || !record(log.observations) || !exact(log.observations, ['eventCount', 'emptyCases', 'timestampRegressionsAcrossSelection', 'distinctActivities'])
    || log.observations.eventCount !== log.events.length || !integer(log.observations.emptyCases, limits.cases) || !integer(log.observations.timestampRegressionsAcrossSelection, limits.events)
    || !Array.isArray(log.observations.distinctActivities) || log.observations.distinctActivities.length > limits.events) return false;
  const cases = new Map(log.selection.caseIds.map(caseId => [caseId, { count: 0, regressions: 0, previous: undefined as number | undefined, first: null as number | null, last: null as number | null }]));
  const ids = new Set<string>(), activities = new Map<string, number>(); let sequence = 0, previous: number | undefined, regressions = 0;
  for (const event of log.events) {
    if (!isProjectedProcessEvent(event) || !cases.has(event.caseId) || ids.has(event.eventId) || event.auditSequence <= sequence || event.auditSequence > log.source.headSequence) return false;
    const row = cases.get(event.caseId)!; row.count++; if (row.count > limits.eventsPerCase) return false;
    const time = Date.parse(event.recordedAt);
    if (row.previous !== undefined && time < row.previous) row.regressions++;
    if (previous !== undefined && time < previous) regressions++;
    row.previous = time; previous = time; row.first ??= event.auditSequence; row.last = event.auditSequence;
    sequence = event.auditSequence; ids.add(event.eventId); activities.set(event.activity, (activities.get(event.activity) ?? 0) + 1);
  }
  let sourceBytes = 0, empty = 0;
  for (const [index, row] of log.cases.entries()) {
    if (!record(row) || !exact(row, ['caseId', 'eventCount', 'selectedRecordBytes', 'timestampRegressions', 'firstEventSequence', 'lastEventSequence']) || row.caseId !== log.selection.caseIds[index]
      || !integer(row.selectedRecordBytes, limits.sourceBytes)) return false;
    const observed = cases.get(row.caseId)!;
    if (row.eventCount !== observed.count || row.timestampRegressions !== observed.regressions || row.firstEventSequence !== observed.first || row.lastEventSequence !== observed.last
      || row.eventCount === 0 && row.selectedRecordBytes !== 0 || row.eventCount > 0 && row.selectedRecordBytes === 0) return false;
    sourceBytes += row.selectedRecordBytes; if (observed.count === 0) empty++;
  }
  const expected = [...activities].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return sourceBytes === log.source.selectedRecordBytes && empty === log.observations.emptyCases && regressions === log.observations.timestampRegressionsAcrossSelection
    && log.observations.distinctActivities.length === expected.length && log.observations.distinctActivities.every((row, index) => record(row) && exact(row, ['activity', 'count']) && row.activity === expected[index][0] && row.count === expected[index][1]);
}
