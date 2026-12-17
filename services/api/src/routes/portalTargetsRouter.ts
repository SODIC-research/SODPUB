import type { Express, Response } from 'express';
import { createPipelinePaths, loadManifest, portalChangeId, publicationNeedsInspection, type PortalTargetChange } from '@sodpub/core';
import { getAuthenticatedActor, requireAnyRole } from '../auth.js';
import { changePortalTarget, readPortalTargets, PortalTargetError } from '../portalTargets.js';
import type { LocalOperations } from '../localOperations.js';
function failure(res: Response, error: unknown) { if (res.destroyed) return; res.status(error instanceof PortalTargetError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
  .json({ error: error instanceof PortalTargetError ? error.code : 'portal-target-unavailable' }); }
export function registerPortalTargetRoutes(app: Express, deps: { dataDir: string; operations?: LocalOperations;
  audit: { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> } }) {
  app.get('/api/jobs/:jobId/portal-targets', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!portalChangeId(req.params.jobId) || Object.keys(req.query).length) { res.status(400).json({ error: 'portal-target-request-invalid' }); return; }
    try {
      if ((await loadManifest(deps.dataDir, req.params.jobId)).status !== 'completed') throw new PortalTargetError('portal-target-job-not-completed');
      const value = await readPortalTargets(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, req.params.jobId);
      if (!res.destroyed) res.json(value);
    } catch (error) { failure(res, error); }
  });
  app.post('/api/jobs/:jobId/portal-targets', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!portalChangeId(req.params.jobId) || Object.keys(req.query).length) { res.status(400).json({ error: 'portal-target-request-invalid' }); return; }
    try {
      if ((await loadManifest(deps.dataDir, req.params.jobId)).status !== 'completed') throw new PortalTargetError('portal-target-job-not-completed');
      const result = await changePortalTarget(createPipelinePaths(deps.dataDir, req.params.jobId).jobDir, req.params.jobId, req.body, getAuthenticatedActor(req), () => {
        if (!deps.operations) return;
        const page = deps.operations.summary(req.params.jobId), selectedKind = (req.body as PortalTargetChange).kind + '-publication';
        if (!page.healthy || !page.accepting || page.queued || page.running || page.dependencies?.length) throw new PortalTargetError('portal-target-operation-pending');
        if (page.items.some(i => i.record.kind === selectedKind && publicationNeedsInspection(i.record))) throw new PortalTargetError('portal-target-inspection-required');
      }, change => deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'portal.target.changed', payload: { changeId: change.changeId, kind: change.kind,
        profileId: change.profileId, configurationSha256: change.configurationSha256, actor: change.actor, rationale: change.rationale, verifiedActor: change.verifiedActor ?? null, requestSha256: change.requestSha256 } }));
      if (!res.destroyed) res.json(result);
    } catch (error) { failure(res, error); }
  });
}
