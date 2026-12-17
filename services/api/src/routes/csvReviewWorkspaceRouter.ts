import type { Express } from 'express';
import { CSV_REVIEW_LIMITS as limits, csvReviewJobId, nativeStartUuid, preservationHash } from '@sodpub/core';
import { createCsvReviewWorkspaces, CsvReviewError, CsvReviewSubmissionRefused } from '../csvReviewWorkspaces.js';
import { getAuthenticatedActor, requireAnyRole } from '../auth.js';
import type { JobExecutor, ExecutionAudit } from '../jobExecution.js';

export function registerCsvReviewWorkspaceRoutes(app: Express, deps: { dataDir: string; executor: JobExecutor; audit: ExecutionAudit }) {
  const reviews = createCsvReviewWorkspaces(deps);
  const unsignedQuery = (v: unknown, fallback: number) => v === undefined ? fallback : typeof v === 'string' && /^(0|[1-9][0-9]{0,5})$/.test(v) ? Number(v) : NaN;
  const retainedRead = (kind: 'catalog' | 'snapshot' | 'observation') => async (req: import('express').Request, res: import('express').Response) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); };
    req.once('aborted', stop); res.once('close', stop); if (req.aborted || res.destroyed) controller.abort();
    try {
      const actor = getAuthenticatedActor(req) ?? null, query = req.query;
      if (kind === 'catalog') {
        if (Object.keys(query).some(k => !['offset', 'limit', 'jobId', 'revision'].includes(k)) || query.jobId !== undefined && !csvReviewJobId(query.jobId)
          || query.revision !== undefined && !preservationHash(query.revision)) throw new CsvReviewError('csv-review-query-invalid', 400);
        const value = await reviews.catalog(actor, { offset: unsignedQuery(query.offset, 0), limit: unsignedQuery(query.limit, 20),
          jobId: query.jobId as string | undefined ?? null, revision: query.revision as string | undefined }, controller.signal);
        if (!res.destroyed) res.json(value);
      } else if (kind === 'observation') {
        if (Object.keys(query).length) throw new CsvReviewError('csv-review-query-invalid', 400);
        const value = await reviews.observation(req.params.jobId, req.params.workspaceId, actor, controller.signal);
        if (!res.destroyed) res.json(value);
      } else {
        if (Object.keys(query).length !== 2 || !preservationHash(query.sourceRevision) || !preservationHash(query.revision)) throw new CsvReviewError('csv-review-query-invalid', 400);
        const result = await reviews.snapshot(req.params.jobId, req.params.workspaceId, actor, query.sourceRevision, query.revision, controller.signal);
        if (!res.destroyed) res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(result.bytes.length),
          'Content-Disposition': `attachment; filename="sodpub-review-${req.params.workspaceId}-${result.revision}.json"`,
          'X-SODPUB-Review-Snapshot': 'sodpub-csv-review-snapshot-1', 'X-SODPUB-Review-Workspace': req.params.workspaceId,
          'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Review-Snapshot, X-SODPUB-Review-Workspace, X-SODPUB-Review-Job, X-SODPUB-Review-Source, X-SODPUB-Review-Revision, X-SODPUB-Review-SHA256',
          'X-SODPUB-Review-Job': req.params.jobId, 'X-SODPUB-Review-Source': result.sourceRevision,
          'X-SODPUB-Review-Revision': result.revision, 'X-SODPUB-Review-SHA256': result.sha256 }).send(result.bytes);
      }
    } catch (error) {
      if (!res.destroyed) res.status(error instanceof CsvReviewError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
        .json({ error: error instanceof CsvReviewError ? error.code : 'csv-review-read-unavailable' });
    } finally { req.off('aborted', stop); res.off('close', stop); }
  };
  app.get('/api/review-workspaces', retainedRead('catalog'));
  app.get('/api/jobs/:jobId/review-workspaces/:workspaceId/observation', retainedRead('observation'));
  app.get('/api/jobs/:jobId/review-workspaces/:workspaceId/snapshot', retainedRead('snapshot'));
  const pageInput = (query: Record<string, unknown>, workspace: boolean) => {
    const allowed = workspace ? ['offset', 'limit', 'requestId', 'requestSha256'] : ['offset', 'limit', 'revision'];
    if (Object.keys(query).some(k => !allowed.includes(k))) throw new CsvReviewError('csv-review-query-invalid', 400);
    const unsigned = (v: unknown, fallback: number) => v === undefined ? fallback : typeof v === 'string' && /^(0|[1-9][0-9]{0,5})$/.test(v) ? Number(v) : NaN;
    const offset = unsigned(query.offset, 0), limit = unsigned(query.limit, limits.pageSize);
    if (!Number.isSafeInteger(offset) || offset > limits.suggestions || !Number.isSafeInteger(limit) || limit < 1 || limit > limits.maximumPage) throw new CsvReviewError('csv-review-query-invalid', 400);
    if (query.revision !== undefined && !preservationHash(query.revision)) throw new CsvReviewError('csv-review-query-invalid', 400);
    if ((query.requestId === undefined) !== (query.requestSha256 === undefined) || query.requestId !== undefined && (typeof query.requestId !== 'string' || typeof query.requestSha256 !== 'string')) throw new CsvReviewError('csv-review-query-invalid', 400);
    if (query.requestId !== undefined && (!nativeStartUuid(query.requestId) || !preservationHash(query.requestSha256))) throw new CsvReviewError('csv-review-query-invalid', 400);
    return { offset, limit, revision: query.revision as string | undefined,
      request: query.requestId === undefined ? undefined : { id: query.requestId as string, pin: query.requestSha256 as string } };
  };
  const read = (workspace: boolean) => async (req: import('express').Request, res: import('express').Response) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    const controller = new AbortController(), stop = () => { if (!res.writableEnded) controller.abort(); }; req.once('aborted', stop); res.once('close', stop);
    if (req.aborted || res.destroyed) controller.abort();
    try {
      const input = pageInput(req.query, workspace), actor = getAuthenticatedActor(req) ?? null;
      const value = workspace ? await reviews.page(req.params.jobId, req.params.workspaceId, actor, input.offset, input.limit, controller.signal, input.request)
        : await reviews.sourcePage(req.params.jobId, input.offset, input.limit, input.revision, controller.signal);
      if (!res.destroyed) res.json(value);
    } catch (error) { if (!res.destroyed) res.status(error instanceof CsvReviewError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503).json({ error: error instanceof CsvReviewError ? error.code : 'csv-review-read-unavailable' }); }
    finally { req.off('aborted', stop); res.off('close', stop); }
  };
  app.get('/api/jobs/:jobId/review-pages', read(false));
  app.get('/api/jobs/:jobId/review-workspaces/:workspaceId', read(true));
  const write = (kind: 'create' | 'change' | 'submit') => async (req: import('express').Request, res: import('express').Response) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      const actor = getAuthenticatedActor(req) ?? null;
      const value = kind === 'create' ? await reviews.create(req.params.jobId, req.params.workspaceId, req.body, actor)
        : kind === 'change' ? await reviews.change(req.params.jobId, req.params.workspaceId, req.params.requestId, req.body, actor)
          : await reviews.submit(req.params.jobId, req.params.workspaceId, req.params.requestId, req.body, actor);
      if (!res.destroyed) res.status(kind === 'create' ? 201 : kind === 'submit' ? value.submission.state === 'accepted' ? 202 : 409 : 200).json(value);
    } catch (error) {
      if (!res.destroyed) res.status(error instanceof CsvReviewError ? error.status : 503).json({ error: error instanceof CsvReviewError ? error.code : 'csv-review-write-unconfirmed',
        ...(error instanceof CsvReviewSubmissionRefused ? { submissionNotStarted: true, requestId: error.requestId, requestSha256: error.requestSha256, detail: error.detail.slice(0, 2000) } : {}) });
    }
  };
  const steward = requireAnyRole(['data-steward']);
  app.post('/api/jobs/:jobId/review-workspaces/:workspaceId', steward, write('create'));
  app.post('/api/jobs/:jobId/review-workspaces/:workspaceId/changes/:requestId', steward, write('change'));
  app.post('/api/jobs/:jobId/review-workspaces/:workspaceId/submit/:requestId', steward, write('submit'));
}
