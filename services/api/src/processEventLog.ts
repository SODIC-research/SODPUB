import { createHash } from "node:crypto";
import { AuditLedgerError, auditUuid, type AuditHeader, type AuditRecord } from "./auditLedger.js";
import type { ProcessAuditSnapshot, ProjectedProcessEvent } from '@sodpub/core';
import type { ProcessEventExportFormat } from '@sodpub/core';
import { serializeProcessEventXes } from './processEventXes.js';

export type AuditReader = {
  summary(): { local: { healthy: boolean; error?: string; storeId?: string; headSequence: number; headSha256: string | null } };
  listRetained(options: { jobId?: string; before?: number; limit: number; kind?: "event" }): { items: AuditHeader[]; hasMore: boolean; nextBefore: number | null };
  getRetained(id: string): Promise<{ record: AuditRecord; sha256: string }>;
};
type ProcessEvent = ProjectedProcessEvent;
export type ProcessEventLog = {
  schemaVersion: "sodpub-process-event-log-1";
  caseId: string;
  source: { storeId: string; headSequence: number; headSha256: string | null; selectedRecordCount: number; selectedRecordBytes: number };
  semantics: { timestamp: "local-audit-retention-time"; order: "audit-sequence"; lifecycle: "point-observations"; activities: "exact-audit-event-types";
    payloadPolicy: "bounded-context-only"; actors: "omitted"; completeBusinessHistory: false };
  observations: { eventCount: number; timestampRegressions: number; distinctActivities: Array<{ activity: string; count: number }> };
  events: ProcessEvent[];
};
const maxEvents = 10000;
const maxSourceBytes = 64 * 1024 * 1024;
const maxOutputBytes = 8 * 1024 * 1024;
const sha256 = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
const tooLarge = () => new AuditLedgerError("invalid_input", "This complete case exceeds the event-export limit (10000 events, 64 MiB source records or 8 MiB output). No partial case was exported.", 413);
const quote = (value: string | number | undefined | null) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export const captureProcessAuditSnapshot = async (audit: AuditReader, through?: number, expected?: Pick<ProcessAuditSnapshot, 'storeId' | 'headSha256'>): Promise<ProcessAuditSnapshot> => {
  const local = audit.summary().local;
  if (!local.healthy || !local.storeId) throw new AuditLedgerError("journal_invalid", "A checked local audit ledger is required for event export.");
  const headSequence = through ?? local.headSequence;
  if (expected && expected.storeId !== local.storeId) throw new AuditLedgerError('revision_conflict', 'The selected audit store changed. Capture a new export selection.', 409);
  if (!Number.isSafeInteger(headSequence) || headSequence < 0 || headSequence > local.headSequence) throw new AuditLedgerError("invalid_input", "Select an existing nonnegative retained head sequence.", 400);
  let headSha256: string | null = null;
  if (headSequence > 0) {
    const header = audit.listRetained({ limit: 1, before: headSequence + 1 }).items[0];
    if (!header || header.sequence !== headSequence) throw new AuditLedgerError("journal_invalid", "Retained snapshot head is missing.");
    const anchor = await audit.getRetained(header.id);
    if (anchor.record.storeId !== local.storeId || anchor.record.sequence !== header.sequence || anchor.record.id !== header.id || anchor.sha256 !== header.sha256 ||
      (headSequence === local.headSequence && anchor.sha256 !== local.headSha256)) throw new AuditLedgerError("journal_invalid", "Retained snapshot head disagrees with the ledger.");
    headSha256 = anchor.sha256;
  }
  if (expected && expected.headSha256 !== headSha256) throw new AuditLedgerError('revision_conflict', 'The selected audit head hash changed. No collection was exported.', 409);
  return { storeId: local.storeId, headSequence, headSha256 };
};
/** A fixed retained head and individually verified immutable records, without reading SQL history. */
export const createProcessEventLog = async (audit: AuditReader, caseId: string, through?: number): Promise<ProcessEventLog> => {
  if (!auditUuid(caseId)) throw new AuditLedgerError("invalid_input", "Select one exact lowercase job UUID for the process case.", 400);
  return createProcessCaseAtSnapshot(audit, caseId, await captureProcessAuditSnapshot(audit, through));
};
export const createProcessCaseAtSnapshot = async (audit: AuditReader, caseId: string, snapshot: ProcessAuditSnapshot,
  budget: { events?: number; sourceBytes?: number; signal?: AbortSignal; exceeded?: () => AuditLedgerError } = {}): Promise<ProcessEventLog> => {
  if (!auditUuid(caseId)) throw new AuditLedgerError('invalid_input', 'Invalid process case identifier.', 400);
  budget.signal?.throwIfAborted();
  const source = { ...snapshot, selectedRecordCount: 0, selectedRecordBytes: 0 };
  const selected: AuditHeader[] = [];
  let before: number | undefined = source.headSequence + 1;
  while (true) {
    budget.signal?.throwIfAborted();
    const page = audit.listRetained({ jobId: caseId, kind: "event", limit: 500, before });
    for (const header of page.items) {
      if (header.sequence > source.headSequence || header.jobId !== caseId || header.kind !== "event") throw new AuditLedgerError("journal_invalid", "Audit case snapshot changed unexpectedly.");
      source.selectedRecordCount += 1; source.selectedRecordBytes += header.bytes;
      if (source.selectedRecordCount > Math.min(maxEvents, budget.events ?? maxEvents) || source.selectedRecordBytes > Math.min(maxSourceBytes, budget.sourceBytes ?? maxSourceBytes)) throw (budget.exceeded ?? tooLarge)();
      selected.push(header);
    }
    if (!page.hasMore) break;
    if (!page.nextBefore || page.nextBefore >= before!) throw new AuditLedgerError("journal_invalid", "Audit pagination did not advance.");
    before = page.nextBefore;
  }
  // Read chronologically in retained sequence, not by possibly regressing clocks.
  selected.reverse();
  const events: ProcessEvent[] = [];
  const counts = new Map<string, number>();
  let timestampRegressions = 0;
  let previousTime: number | undefined;
  for (const header of selected) {
    budget.signal?.throwIfAborted();
    const { record, sha256: recordHash } = await audit.getRetained(header.id);
    if (record.storeId !== source.storeId || record.sequence !== header.sequence || recordHash !== header.sha256 || record.body.kind !== "event" ||
      record.body.event.jobId !== caseId || record.body.event.eventType !== header.eventType || record.recordedAt !== header.recordedAt) {
      throw new AuditLedgerError("journal_invalid", "Verified audit record disagrees with the selected case header.");
    }
    const input = record.body.event;
    const payload = input.payload;
    const event: ProcessEvent = { caseId, activity: input.eventType, recordedAt: record.recordedAt, eventId: record.id, auditSequence: record.sequence, auditSha256: recordHash };
    // Deliberately bounded enum projections only. No body spreading, names,
    // rationales, CSV values, target URLs, credentials or arbitrary payload fields.
    if (payload?.operation === "prepare" || payload?.operation === "complete") event.operation = payload.operation;
    if (payload?.action === "pause" || payload?.action === "cancel" || payload?.action === "resume") event.action = payload.action;
    if (input.eventType === "review.submitted") event.reviewOrigin = payload?.mode === "automatic" ? "automatic" : payload?.mode === "human-review" ? "submitted" : "unspecified";
    if (Number.isSafeInteger(payload?.attempt) && Number(payload?.attempt) >= 1 && Number(payload?.attempt) <= 10000) event.executionAttempt = Number(payload!.attempt);
    if (typeof payload?.intentEpoch === "string" && /^[a-f0-9]{64}$/.test(payload.intentEpoch)) event.intentEpoch = payload.intentEpoch;
    if (payload?.coordinator === "local" || payload?.coordinator === "zeebe") event.coordinator = payload.coordinator;
    if (typeof payload?.stepTimestamp === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(payload.stepTimestamp) && Number.isFinite(Date.parse(payload.stepTimestamp))) event.sourceTimestamp = payload.stepTimestamp;
    const time = Date.parse(record.recordedAt);
    if (previousTime !== undefined && time < previousTime) timestampRegressions += 1;
    previousTime = time;
    counts.set(event.activity, (counts.get(event.activity) ?? 0) + 1);
    events.push(event);
  }
  return {
    schemaVersion: "sodpub-process-event-log-1", caseId, source,
    semantics: { timestamp: "local-audit-retention-time", order: "audit-sequence", lifecycle: "point-observations", activities: "exact-audit-event-types",
      payloadPolicy: "bounded-context-only", actors: "omitted", completeBusinessHistory: false },
    observations: { eventCount: events.length, timestampRegressions, distinctActivities: [...counts].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([activity, count]) => ({ activity, count })) },
    events
  };
};
export const serializeProcessEventLog = (log: ProcessEventLog, format: ProcessEventExportFormat) => {
  if (format === 'xes') return serializeProcessEventXes(log, maxOutputBytes);
  const columns = ["case_id", "activity", "recorded_at", "event_id", "audit_sequence", "audit_record_sha256", "operation", "control_action", "review_origin", "source_timestamp", "execution_attempt", "intent_epoch", "coordinator", "source_store_id", "source_head_sequence", "source_head_sha256", "log_schema", "timestamp_semantics", "event_semantics"];
  const body = format === "json" ? JSON.stringify(log, null, 2) + "\n" : [
    columns.map(quote).join(","),
    ...log.events.map(event => [event.caseId, event.activity, event.recordedAt, event.eventId, event.auditSequence, event.auditSha256,
      event.operation, event.action, event.reviewOrigin, event.sourceTimestamp, event.executionAttempt, event.intentEpoch, event.coordinator, log.source.storeId, log.source.headSequence, log.source.headSha256,
      log.schemaVersion, log.semantics.timestamp, log.semantics.lifecycle].map(quote).join(","))
  ].join("\r\n") + "\r\n";
  if (Buffer.byteLength(body, "utf8") > maxOutputBytes) throw tooLarge();
  return { body, sha256: sha256(body), contentType: format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
    filename: `sodpub-process-${log.caseId}-store-${log.source.storeId}-head-${log.source.headSequence}.${format}` };
};
