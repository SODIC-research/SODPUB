import type { Express, Request, Response } from 'express';
import { type WorkbenchDraftKind, type WorkbenchDraftObservation } from '@sodpub/core';
import { authMode, getAuthenticatedActor, requireAnyRole } from '../auth.js';
import { ArchiveError } from '../archivalFiles.js';
import { createWorkbenchDrafts, WorkbenchDraftError } from '../workbenchDrafts.js';

const ownerFor = (req: Request) => {
  const verifiedActor = getAuthenticatedActor(req);
  if (authMode() === 'principals') {
    if (!verifiedActor) throw new WorkbenchDraftError('draft-personal-identity-required', 403);
    return { owner: { scope: 'personal-account' as const, id: verifiedActor.principalId }, verifiedActor };
  }
  return { owner: { scope: 'installation-shared' as const, id: 'installation' as const } };
};
function send(res: Response, value: WorkbenchDraftObservation) {
  res.set({ 'Cache-Control': 'no-store', ETag: '"' + value.revision + '"', 'Access-Control-Expose-Headers': 'ETag' }).vary('Authorization').json(value);
}
function fail(res: Response, error: unknown) {
  res.set('Cache-Control', 'no-store').status(error instanceof WorkbenchDraftError || error instanceof ArchiveError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
    .json({ error: error instanceof WorkbenchDraftError || error instanceof ArchiveError ? error.code : 'draft-unavailable' });
}
export function registerWorkbenchDraftRoutes(app: Express, deps: Parameters<typeof createWorkbenchDrafts>[0]) {
  const drafts = createWorkbenchDrafts(deps), route = '/api/jobs/:jobId/drafts/:kind';
  app.get('/api/jobs/:jobId/drafts', requireAnyRole(['data-steward']), async (req, res) => {
    try {
      const value = await drafts.inventory(req.params.jobId, ownerFor(req));
      res.set({ 'Cache-Control': 'no-store', ETag: 'W/"' + value.revision + '"', 'Access-Control-Expose-Headers': 'ETag' }).vary('Authorization').json(value);
    } catch (error) { fail(res, error); }
  });
  app.get(route + '/saved', requireAnyRole(['data-steward']), async (req, res) => {
    try {
      const value = await drafts.savedDownload(req.params.jobId, req.params.kind as WorkbenchDraftKind, ownerFor(req), req.query.version);
      res.set({ 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(value.bytes.length),
        'Content-Disposition': 'attachment; filename="sodpub-' + req.params.kind + '-draft.json"',
        'X-SODPUB-Draft-Version': value.version, 'X-SODPUB-SHA256': value.sha256,
        'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Draft-Version, X-SODPUB-SHA256' }).vary('Authorization').send(value.bytes);
    } catch (error) { fail(res, error); }
  });
  app.get(route, requireAnyRole(['data-steward']), async (req, res) => {
    try { send(res, await drafts.read(req.params.jobId, req.params.kind as WorkbenchDraftKind, ownerFor(req))); } catch (error) { fail(res, error); }
  });
  for (const method of ['put', 'delete'] as const) app[method](route, requireAnyRole(['data-steward']), async (req, res) => {
    try { send(res, await drafts.write(req.params.jobId, req.params.kind as WorkbenchDraftKind, ownerFor(req), req.get('If-Match'), req.body, method === 'put' ? 'save' : 'delete')); }
    catch (error) { fail(res, error); }
  });
}
