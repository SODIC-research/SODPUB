import type { Express, Request, Response } from 'express';
import { DATASET_VERSION_LINK_LIMITS as limits, nativeStartUuid, preservationHash, isDatasetVersionLinkRequest } from '@sodpub/core';
import { readDatasetVersionLinks, changeDatasetVersionLink, exportDatasetVersionHistory, inspectDatasetVersionRequest, DatasetVersionLinkError } from '../datasetVersionLinks.js';
import { getAuthenticatedActor, requireAnyRole } from '../auth.js';
import type { LocalOperations } from '../localOperations.js';

export function registerDatasetVersionLinkRoutes(app: Express, deps: { dataDir: string; operations?: LocalOperations;
  audit: { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> } }) {
  let active = 0;
  const action = (write: boolean, work: (req: Request, res: Response, signal: AbortSignal) => Promise<void>) => async (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (!nativeStartUuid(req.params.jobId)) { res.status(400).json({ error: 'dataset-version-job-invalid' }); return; }
    if (active >= limits.readers) { res.status(429).json({ error: 'dataset-version-busy' }); return; }
    active++; const controller = new AbortController(); let done = false, responseDone = false, released = false;
    const release = () => { if (released || !done || !responseDone) return; released = true; active--; clearTimeout(timer); req.off('aborted', abort); res.off('finish', finish); res.off('close', close); };
    const abort = () => { if (!write) controller.abort(); }, finish = () => { responseDone = true; release(); }, close = () => { responseDone = true; abort(); release(); };
    const timer = setTimeout(() => { controller.abort(); if (!res.writableFinished) res.destroy(); }, limits.deadlineMs); timer.unref();
    req.once('aborted', abort); res.once('finish', finish); res.once('close', close); if (req.aborted || res.destroyed) abort();
    try { await work(req, res, controller.signal); }
    catch (error) { if (!res.destroyed && !res.headersSent) res.status(error instanceof DatasetVersionLinkError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
      .json({ error: error instanceof DatasetVersionLinkError ? error.code : 'dataset-version-unavailable' }); else if (!res.destroyed) res.destroy(); }
    finally { done = true; if (res.destroyed || res.writableFinished) responseDone = true; release(); }
  };
  const steward = requireAnyRole(['data-steward', 'admin']);
  app.get('/api/jobs/:jobId/version-links', steward, action(false, async (req, res, signal) => {
    if (Object.keys(req.query).some(k => k !== 'parentJobId') || req.query.parentJobId !== undefined && !nativeStartUuid(req.query.parentJobId)) throw new DatasetVersionLinkError('dataset-version-query-invalid', 400);
    const value = await readDatasetVersionLinks(deps.dataDir, req.params.jobId, { parentJobId: req.query.parentJobId as string | undefined }, signal);
    if (!res.destroyed) res.json(value);
  }));
  app.put('/api/jobs/:jobId/version-links/:requestId', steward, action(true, async (req, res, signal) => {
    if (Object.keys(req.query).length || !nativeStartUuid(req.params.requestId) || !isDatasetVersionLinkRequest(req.body) || req.body.requestId !== req.params.requestId) throw new DatasetVersionLinkError('dataset-version-request-invalid', 400);
    const value = await changeDatasetVersionLink(deps.dataDir, req.params.jobId, req.body, signal, getAuthenticatedActor(req), () => {
      for (const jobId of [req.params.jobId, ...(req.body.parent ? [req.body.parent.jobId] : [])]) {
        if (!deps.operations) continue; const page = deps.operations.summary(jobId);
        if (!page.healthy || !page.accepting || page.queued || page.running || page.dependencies?.length) throw new DatasetVersionLinkError('dataset-version-operation-pending');
      }
    }, record => deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'dataset.predecessor.declared', payload: {
      requestId: record.request.requestId, requestSha256: record.requestSha256, parentJobId: record.request.parent?.jobId ?? null,
      versionLabel: record.request.versionLabel, actor: record.request.actor, rationale: record.request.rationale, verifiedActor: record.verifiedActor ?? null } }));
    if (!res.destroyed) res.json(value);
  }));
  app.get('/api/jobs/:jobId/version-links/history', steward, action(false, async (req, res, signal) => {
    if (Object.keys(req.query).length !== 1 || !preservationHash(req.query.revision)) throw new DatasetVersionLinkError('dataset-version-query-invalid', 400);
    const value = await exportDatasetVersionHistory(deps.dataDir, req.params.jobId, req.query.revision as string, signal);
    if (!res.destroyed) res.set({ 'Content-Type': 'application/json', 'Content-Length': String(value.bytes.length),
      'Content-Disposition': `attachment; filename="sodpub-version-links-${req.params.jobId}-${value.revision}.json"`,
      'X-SODPUB-Version-Revision': value.revision, 'X-SODPUB-SHA256': value.sha256, 'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Version-Revision, X-SODPUB-SHA256' }).send(value.bytes);
  }));
  app.get('/api/jobs/:jobId/version-links/requests/:requestId', steward, action(false, async (req, res, signal) => {
    if (!nativeStartUuid(req.params.requestId) || Object.keys(req.query).length !== 1 || !preservationHash(req.query.requestSha256)) throw new DatasetVersionLinkError('dataset-version-query-invalid', 400);
    const value = await inspectDatasetVersionRequest(deps.dataDir, req.params.jobId, req.params.requestId, req.query.requestSha256 as string, signal);
    if (!res.destroyed) res.json(value);
  }));
}
