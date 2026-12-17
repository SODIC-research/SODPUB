import type { Express } from "express";
import type { createAuditLogger } from "../audit.js";
import { AuditLedgerError, auditUuid, type AuditPayload } from "../auditLedger.js";
import { requireAnyRole, requireMinimumRole } from "../auth.js";
import { createProcessEventLog, serializeProcessEventLog } from "../processEventLog.js";
import { parseProcessCollectionRequest, createProcessEventCollection, serializeProcessEventCollection } from '../processEventCollection.js';
import { PROCESS_EVENT_XES_SCHEMA } from '@sodpub/core';

export const registerAuditOperationsRoutes = (app: Express, deps: { audit: ReturnType<typeof createAuditLogger> }) => {
  const readRole = requireMinimumRole("auditor");
  const writeRole = requireAnyRole(["operator"]);
  let collectionExportActive = false;
  const errorResponse = (res: import("express").Response, error: unknown) => {
    res.status(error instanceof AuditLedgerError ? error.status : 503).json({ error: error instanceof AuditLedgerError ? error.message : "Operational audit is unavailable.", code: error instanceof AuditLedgerError ? error.code : "storage_error" });
  };
  app.get("/api/ops/audit", readRole, (_req, res) => {
    res.set("Cache-Control", "no-store").json(deps.audit.summary());
  });
  app.get("/api/ops/audit/entries", readRole, (req, res) => {
    try {
      const integer = (value: unknown, fallback?: number) => {
        if (value === undefined) return fallback;
        if (typeof value !== "string" || !/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value))) throw new AuditLedgerError("invalid_input", "Use canonical positive integer pagination values.", 400);
        return Number(value);
      };
      const limit = integer(req.query.limit, 100)!;
      const before = integer(req.query.before);
      if (limit > 500) throw new AuditLedgerError("invalid_input", "Audit pages contain at most 500 records.", 400);
      const jobId = req.query.jobId;
      if (jobId !== undefined && (typeof jobId !== "string" || !jobId.length || jobId.length > 2000)) throw new AuditLedgerError("invalid_input", "Invalid job/scope filter.", 400);
      const kind = req.query.kind;
      if (kind !== undefined && (typeof kind !== "string" || !["job", "event", "review"].includes(kind))) throw new AuditLedgerError("invalid_input", "Invalid audit record kind.", 400);
      res.set("Cache-Control", "no-store").json(deps.audit.listRetained({ limit, before, jobId: jobId as string | undefined, kind: kind as AuditPayload["kind"] | undefined }));
    } catch (error) { errorResponse(res, error); }
  });
  app.get("/api/ops/audit/entries/:recordId", readRole, async (req, res) => {
    try {
      if (!auditUuid(req.params.recordId)) throw new AuditLedgerError("invalid_input", "Invalid audit record identifier.", 400);
      res.set("Cache-Control", "no-store").json(await deps.audit.getRetained(req.params.recordId));
    } catch (error) { errorResponse(res, error); }
  });
  app.get("/api/ops/audit/process-log", readRole, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (!auditUuid(req.query.jobId) || (req.query.format !== undefined && req.query.format !== "json" && req.query.format !== "csv" && req.query.format !== 'xes')) throw new AuditLedgerError("invalid_input", "Provide one lowercase jobId UUID and format=json, csv or xes.", 400);
      const through = req.query.through;
      if (through !== undefined && (typeof through !== "string" || !/^(0|[1-9][0-9]*)$/.test(through) || !Number.isSafeInteger(Number(through)))) throw new AuditLedgerError("invalid_input", "Use a canonical nonnegative through sequence.", 400);
      const log = await createProcessEventLog(deps.audit, req.query.jobId, through === undefined ? undefined : Number(through));
      const format = req.query.format === 'xes' ? 'xes' : req.query.format === 'csv' ? 'csv' : 'json';
      const exported = serializeProcessEventLog(log, format);
      res.set({ "Cache-Control": "no-store", "Content-Type": exported.contentType,
        "Content-Disposition": `attachment; filename="${exported.filename}"`, "X-SODPUB-Export-SHA256": exported.sha256,
        "X-SODPUB-Audit-Head-Sequence": String(log.source.headSequence), "X-SODPUB-Audit-Store": log.source.storeId,
        "X-SODPUB-Audit-Head-SHA256": log.source.headSha256 ?? 'none',
        'X-SODPUB-Process-Schema': format === 'xes' ? PROCESS_EVENT_XES_SCHEMA : log.schemaVersion,
        'X-SODPUB-Process-Case': log.caseId,
        "Access-Control-Expose-Headers": "X-SODPUB-Export-SHA256, X-SODPUB-Audit-Head-Sequence, X-SODPUB-Audit-Store, X-SODPUB-Audit-Head-SHA256, X-SODPUB-Process-Schema, X-SODPUB-Process-Case" }).send(exported.body);
    } catch (error) { errorResponse(res, error); }
  });
  app.post('/api/ops/audit/process-log/collection', readRole, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    let ownsExport = false;
    const controller = new AbortController(), stop = () => controller.abort();
    req.once('aborted', stop); res.once('close', stop);
    if (req.aborted || res.destroyed) stop();
    try {
      const request = parseProcessCollectionRequest(req.body);
      if (collectionExportActive) throw new AuditLedgerError('revision_conflict', 'Another complete process collection is being exported. Retry explicitly after it finishes.', 409);
      collectionExportActive = true; ownsExport = true;
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
      const log = await createProcessEventCollection(deps.audit, request.selection, signal);
      const exported = serializeProcessEventCollection(log, request.format); signal.throwIfAborted();
      res.set({ 'Content-Type': exported.contentType, 'Content-Disposition': `attachment; filename="${exported.filename}"`, 'Content-Length': String(Buffer.byteLength(exported.body, 'utf8')),
        'X-SODPUB-Export-SHA256': exported.sha256, 'X-SODPUB-Audit-Head-Sequence': String(log.source.headSequence), 'X-SODPUB-Audit-Head-SHA256': log.source.headSha256 ?? 'none',
        'X-SODPUB-Audit-Store': log.source.storeId, 'X-SODPUB-Selection-SHA256': log.selectionSha256, 'X-SODPUB-Process-Schema': request.format === 'xes' ? PROCESS_EVENT_XES_SCHEMA : log.schemaVersion,
        'Access-Control-Expose-Headers': 'X-SODPUB-Export-SHA256, X-SODPUB-Audit-Head-Sequence, X-SODPUB-Audit-Head-SHA256, X-SODPUB-Audit-Store, X-SODPUB-Selection-SHA256, X-SODPUB-Process-Schema' }).send(exported.body);
    } catch (error) { if (!res.destroyed && !res.headersSent) errorResponse(res, error); }
    finally { if (ownsExport) collectionExportActive = false; req.off('aborted', stop); res.off('close', stop); }
  });
  app.post("/api/ops/audit/delivery", writeRole, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw new AuditLedgerError("invalid_input", "Provide a delivery confirmation object.", 400);
      res.status(202).set("Cache-Control", "no-store").json(await deps.audit.configureDelivery(req.body));
    } catch (error) { errorResponse(res, error); }
  });
  app.post("/api/ops/audit/delivery/retry", writeRole, (_req, res) => {
    res.status(202).set("Cache-Control", "no-store").json(deps.audit.retryDelivery());
  });
};
