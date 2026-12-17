import path from "node:path";
import type { ReviewDecision, SodpubJobManifest } from "@sodpub/core";
import { AuditLedgerError, createAuditLedger, type AuditPayload } from "./auditLedger.js";
import { AuditDeliveryConflict, createAuditPostgres } from "./auditPostgres.js";

export type AuditEventInput = { jobId?: string; eventType: string; payload?: Record<string, unknown> };
export const createAuditLogger = (options: { dataDir?: string } = {}) => {
  const megabytes = Number(process.env.SODPUB_AUDIT_MAX_MB ?? 512);
  if (!Number.isInteger(megabytes) || megabytes < 16 || megabytes > 32768) throw new Error("SODPUB_AUDIT_MAX_MB must be an integer from 16 to 32768.");
  const ledger = createAuditLedger(path.resolve(options.dataDir ?? process.env.SODPUB_DATA_DIR ?? "./data"), megabytes * 1024 * 1024);
  const database = createAuditPostgres();
  let active: Promise<void> | undefined;
  let interval: ReturnType<typeof setInterval> | undefined;
  let continuation: ReturnType<typeof setTimeout> | undefined;
  let closing = false;
  let paused = false;
  let ready = false;
  let initialized = false;
  let failure: "database_unavailable" | "local_storage_unavailable" | "delivery_conflict" | undefined;
  let lastAttemptAt: string | undefined;
  let lastFailureAt: string | undefined;
  const summary = () => {
    const local = ledger.status();
    const targetMatches = Boolean(database.target && local.binding?.target.fingerprint === database.target.fingerprint);
    return { schemaVersion: "sodpub-operational-audit-1", enabled: database.enabled, localEnabled: true,
      local, destination: database.target ?? null,
      delivery: { mode: !local.healthy ? "blocked" : !database.enabled ? "local_only" : !targetMatches ? "confirmation_required" : failure ? "retrying" : "enabled",
        active: Boolean(active), ready, lastAttemptAt, lastFailureAt, error: failure,
        targetMatches, currentTargetStartSequence: local.binding?.startSequence ?? null },
      limits: { maximumEntries: 100000, maximumRecordBytes: 32 * 1024 * 1024 },
      interpretation: "Retained operational records and database delivery receipts; domain evidence remains authoritative. A successful local audit write is not publication approval." };
  };
  const flush = () => {
    if (active) return active;
    const state = summary();
    if (closing || paused || failure === "delivery_conflict" || !initialized || !state.local.healthy || !database.target || !state.delivery.targetMatches) return Promise.resolve();
    const target = database.target;
    active = (async () => {
      lastAttemptAt = new Date().toISOString();
      try {
        if (!ready) { await database.init(); ready = true; }
        for (let count = 0; count < 50 && !closing && !paused; count++) {
          const next = await ledger.next(target.fingerprint);
          if (!next) break;
          await database.deliver(next.record, next.sha256);
          await ledger.acknowledge(next.sequence, next.sha256, target.fingerprint);
        }
        failure = undefined;
      } catch (error) {
        failure = error instanceof AuditDeliveryConflict ? "delivery_conflict" : error instanceof AuditLedgerError ? "local_storage_unavailable" : "database_unavailable";
        lastFailureAt = new Date().toISOString(); ready = false;
        // Status uses fixed codes. Never log DSNs, raw SQL values or error text.
        console.warn(`Operational audit delivery paused: ${failure}. Retained records will be retried.`);
      }
    })().finally(() => {
      active = undefined;
      if (!closing && !paused && !failure && ledger.status().pendingCount) {
        continuation = setTimeout(() => { void flush(); }, 0); continuation.unref();
      }
    });
    return active;
  };
  const init = async () => {
    if (initialized) return { enabled: database.enabled, retained: true };
    try {
      await ledger.init();
      initialized = true;
      const local = ledger.status();
      // A fresh, empty store adopts the explicitly configured database. Enabling
      // or changing a destination for retained history requires a reviewed bind.
      if (database.target && !local.binding && local.retainedCount === 0) await ledger.bind(database.target, local.revision, "pending");
    } catch { initialized = true; console.warn("Local operational audit is unavailable. Inspect audit storage status before continuing."); }
    interval = setInterval(() => { void flush(); }, 5000); interval.unref();
    void flush();
    return { enabled: database.enabled, retained: ledger.status().healthy };
  };
  const retain = async (body: AuditPayload) => {
    if (closing || !initialized) throw new AuditLedgerError("storage_error", "Operational audit is not accepting writes.");
    const record = await ledger.append(body);
    void flush();
    return { enabled: database.enabled, retained: true, ...record };
  };
  const upsertJob = (manifest: SodpubJobManifest) => retain({ kind: "job", manifest });
  const recordEvent = (event: AuditEventInput) => retain({ kind: "event", event });
  const recordReviewDecisions = async (jobId: string, decisions: ReviewDecision[], decisionOrigin: "automatic" | "submitted" | "unspecified" = "unspecified") => ({ ...await retain({ kind: "review", jobId, decisions, decisionOrigin }), count: decisions.length });
  const listEvents = async (jobId: string) => {
    const page = ledger.list({ jobId, kind: "event", limit: 500 });
    const local = await Promise.all(page.items.map(async item => {
      const { record } = await ledger.get(item.id);
      if (record.body.kind !== "event") throw new AuditLedgerError("journal_invalid", "Unexpected audit event record.");
      return { event_id: record.id, job_id: jobId, event_type: record.body.event.eventType, event_payload: record.body.event.payload ?? {}, created_at: record.recordedAt };
    }));
    let remote: Record<string, unknown>[] = [];
    let databaseHistoryAvailable = false;
    if (database.enabled) {
      try { remote = await database.listEvents(jobId); databaseHistoryAvailable = true; } catch { /* Retained events remain readable during an outage. */ }
    }
    const merged = new Map<string, Record<string, unknown>>();
    for (const event of [...remote.slice(0, 500), ...local]) merged.set(String(event.event_id), event);
    const events = [...merged.values()].sort((a, b) => String(a.created_at instanceof Date ? a.created_at.toISOString() : a.created_at).localeCompare(String(b.created_at instanceof Date ? b.created_at.toISOString() : b.created_at)));
    return { enabled: database.enabled, retained: true, source: "local-and-available-database-history", databaseHistoryAvailable,
      events, truncated: page.hasMore || remote.length > 500, nextBeforeSequence: page.nextBefore };
  };
  const configureDelivery = async (input: { revision?: unknown; confirmed?: unknown; mode?: unknown; actor?: unknown; rationale?: unknown }) => {
    if (!database.target) throw new AuditLedgerError("invalid_input", "Configure a PostgreSQL destination before confirming delivery.", 400);
    if (input.confirmed !== true || typeof input.revision !== "string" || !["pending", "all"].includes(String(input.mode))) throw new AuditLedgerError("invalid_input", "Confirm the current destination preview and select pending or all retained records.", 400);
    if (typeof input.actor !== "string" || !input.actor.trim() || input.actor.length > 200 || typeof input.rationale !== "string" || !input.rationale.trim() || input.rationale.length > 2000) throw new AuditLedgerError("invalid_input", "Identify the confirming operator and explain the delivery scope.", 400);
    if (paused) throw new AuditLedgerError("revision_conflict", "Audit delivery configuration is already changing.", 409);
    paused = true;
    try {
      await active;
      await ledger.bind(database.target, input.revision, input.mode as "pending" | "all", input.actor.trim(), input.rationale.trim());
      failure = undefined; ready = false;
    } finally { paused = false; }
    void flush(); return summary();
  };
  const retryDelivery = () => { if (failure === "delivery_conflict") failure = undefined; void flush(); return summary(); };
  const listRetained = (options: { jobId?: string; before?: number; limit: number; kind?: AuditPayload["kind"] }) => ledger.list(options);
  const getRetained = (id: string) => ledger.get(id);
  const close = async () => {
    closing = true; clearInterval(interval); clearTimeout(continuation);
    await active; await ledger.close(); await database.close();
  };
  return { enabled: database.enabled, init, upsertJob, recordEvent, recordReviewDecisions, listEvents,
    summary, configureDelivery, retryDelivery, listRetained, getRetained, close };
};
