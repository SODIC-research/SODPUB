import type { Express, Response } from "express";
import { pipeline } from "node:stream/promises";
import { getAuthenticatedActor, requireAnyRole, requireMinimumRole } from "../auth.js";
import { ArchiveError } from "../archivalFiles.js";
import { createArchivalRelease, openArchivalDownload, readArchivalHistory, readArchivalPreview, readArchivalRelease,readArchivalCase } from "../archivalReleases.js";
import {ARCHIVAL_CASE_LIMITS,nativeStartUuid} from '@sodpub/core';

type Audit = { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> };
function fail(res: Response, error: unknown) {
  if (res.headersSent) { res.destroy(); return; }
  const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
  res.status(error instanceof ArchiveError ? error.status : missing ? 404 : 503).json({ error: error instanceof ArchiveError ? error.code : missing ? "archive-not-found" : "archive-unavailable" });
}

export function registerArchivalReleaseRoutes(app: Express, deps: { dataDir: string; audit: Audit }) {
  let caseReaders=0;
  app.get('/api/jobs/:jobId/releases/:releaseId/case',requireMinimumRole('auditor'),async(req,res)=>{
    res.set('Cache-Control','no-store').vary('Authorization');if(!nativeStartUuid(req.params.jobId)||!nativeStartUuid(req.params.releaseId)||Object.keys(req.query).length){res.status(400).json({error:'archive-case-query-invalid'});return;}
    if(caseReaders>=ARCHIVAL_CASE_LIMITS.readers){res.status(429).json({error:'archive-case-busy'});return;}caseReaders++;
    const controller=new AbortController();let done=false,ended=false,released=false;
    const release=()=>{if(released||!done||!ended)return;released=true;caseReaders--;clearTimeout(timer);req.off('aborted',abort);res.off('close',close);res.off('finish',finish);};
    const abort=()=>controller.abort(),close=()=>{ended=true;abort();release();},finish=()=>{ended=true;release();};
    const timer=setTimeout(()=>{abort();if(!res.writableFinished)res.destroy();},ARCHIVAL_CASE_LIMITS.deadlineMs);timer.unref();req.once('aborted',abort);res.once('close',close);res.once('finish',finish);if(req.aborted||res.destroyed)abort();
    try{const value=await readArchivalCase(deps.dataDir,req.params.jobId,req.params.releaseId,controller.signal);controller.signal.throwIfAborted();
      if(!res.destroyed)res.set({'Content-Type':'application/json','Content-Length':String(value.bytes.length),'Content-Disposition':`attachment; filename="sodpub-case-${req.params.releaseId}-${value.sha256}.json"`,
        'X-SODPUB-Case-SHA256':value.sha256,'X-SODPUB-Receipt-SHA256':value.receiptSha256,'X-SODPUB-Archive-SHA256':value.archiveSha256,
        'Access-Control-Expose-Headers':'Content-Length,X-SODPUB-Case-SHA256,X-SODPUB-Receipt-SHA256,X-SODPUB-Archive-SHA256'}).send(value.bytes);
    }catch(error){if(!res.destroyed)fail(res,error);}finally{done=true;if(res.destroyed||res.writableFinished)ended=true;release();}
  });
  app.get("/api/jobs/:jobId/releases", requireMinimumRole("auditor"), async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json(await readArchivalHistory(deps.dataDir, req.params.jobId)); } catch (error) { fail(res, error); }
  });
  app.get("/api/jobs/:jobId/releases/preview", requireMinimumRole("auditor"), async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json(await readArchivalPreview(deps.dataDir, req.params.jobId)); } catch (error) { fail(res, error); }
  });
  app.post("/api/jobs/:jobId/releases", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const body = req.body ?? {};
      const result = await createArchivalRelease(deps.dataDir, req.params.jobId, { releaseId: body.releaseId, revision: body.revision, actor: body.actor, rationale: body.rationale, confirmed: body.confirmed, reconcileOnly: body.reconcileOnly, verifiedActor: getAuthenticatedActor(req) });
      let auditRecorded = false;
      try {
        await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: result.reused ? "archive.creation.replayed" : "archive.created", payload: {
          releaseId: result.release.releaseId, receiptSha256: result.release.receiptSha256, sourceRevision: result.release.sourceRevision, archiveSha256: result.release.archive.sha256, actor: result.release.actor, verifiedActor: getAuthenticatedActor(req) ?? null, reconcileOnly: body.reconcileOnly === true
        } });
        auditRecorded = true;
      } catch { /* The archive is already committed. Audit health reports storage failures separately. */ }
      res.status(result.reused ? 200 : 201).location(`/api/jobs/${req.params.jobId}/releases/${result.release.releaseId}`).json({ ...result, auditRecorded });
    } catch (error) { fail(res, error); }
  });
  app.get("/api/jobs/:jobId/releases/:releaseId", requireMinimumRole("auditor"), async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json(await readArchivalRelease(deps.dataDir, req.params.jobId, req.params.releaseId)); } catch (error) { fail(res, error); }
  });
  app.get("/api/jobs/:jobId/releases/:releaseId/download", requireMinimumRole("auditor"), async (req, res) => {
    res.set("Cache-Control", "no-store");
    let opened: Awaited<ReturnType<typeof openArchivalDownload>> | undefined;
    try {
      opened = await openArchivalDownload(deps.dataDir, req.params.jobId, req.params.releaseId);
      res.set({ "Content-Type": "application/zip", "Content-Length": String(opened.record.archive.bytes),
        "Content-Disposition": `attachment; filename="sodpub-${opened.record.jobId}-${opened.record.releaseId}.zip"`,
        "X-SODPUB-Archive-SHA256": opened.record.archive.sha256, "X-SODPUB-Receipt-SHA256": opened.receiptSha256,
        "Access-Control-Expose-Headers": "X-SODPUB-Archive-SHA256,X-SODPUB-Receipt-SHA256,Content-Length" });
      // Reuse the same opened file description that was hashed; do not reopen a pathname after checking it.
      await pipeline(opened.handle.createReadStream({ start: 0, end: opened.record.archive.bytes - 1 }), res);
    } catch (error) { fail(res, error); }
    finally { await opened?.handle.close().catch(() => undefined); }
  });
}
