import type { Express, Response } from 'express';
import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import { LOCAL_OPERATION_KINDS, LOCAL_OPERATION_FILTERS, type LocalOperationKind, type LocalOperationFilter } from '@sodpub/core';
import { getAuthenticatedActor, requireAnyRole, requireMinimumRole } from '../auth.js';
import { LocalOperationError } from '../localOperationActions.js';
import { ArchiveError } from '../archivalFiles.js';
import type { LocalOperations } from '../localOperations.js';
import { MetadataRevisionConflict } from '../metadataMutation.js';
import { ComposedRdfError } from '../composedRdf.js';
import { PublicRdfDistributionBusy } from '../publicRdfDistribution.js';

function fail(res: Response, error: unknown) {
  if (sendSemanticComputationAdmissionFailure(error, res)) return;
  if (error instanceof PublicRdfDistributionBusy) { res.status(429).json({ error: 'operation-preview-busy' }); return; }
  if (error instanceof MetadataRevisionConflict) { res.status(409).json({ error: 'operation-input-changed' }); return; }
  res.status(error instanceof LocalOperationError || error instanceof ArchiveError || error instanceof ComposedRdfError ? error.status : (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 503)
    .json({ error: error instanceof LocalOperationError || error instanceof ArchiveError || error instanceof ComposedRdfError ? error.code : 'operation-unavailable' });
}
export function registerLocalOperationRoutes(app: Express, operations: LocalOperations) {
  const selection = (query: Record<string, unknown>) => {
    if ((query.filter !== undefined && !LOCAL_OPERATION_FILTERS.includes(query.filter as LocalOperationFilter))
      || (query.before !== undefined && typeof query.before !== 'string')) throw new LocalOperationError('operation-selection-invalid', 400);
    return { filter: query.filter as LocalOperationFilter | undefined, before: query.before as string | undefined };
  };
  app.get('/api/operations', requireMinimumRole('auditor'), (req, res) => {
    res.set('Cache-Control', 'no-store'); try { res.json(operations.summary(undefined, selection(req.query))); } catch (error) { fail(res, error); }
  });
  app.get('/api/jobs/:jobId/operations', requireMinimumRole('auditor'), (req, res) => {
    res.set('Cache-Control', 'no-store'); try { res.json(operations.summary(req.params.jobId, selection(req.query))); } catch (error) { fail(res, error); }
  });
  app.get('/api/jobs/:jobId/operations/preview', requireAnyRole(['data-steward']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!LOCAL_OPERATION_KINDS.includes(req.query.kind as LocalOperationKind)) { res.status(400).json({ error: 'operation-kind-invalid' }); return; }
    try {
      let graphPolicy: unknown;
      if (req.query.graphPolicy !== undefined) {
        if (typeof req.query.graphPolicy !== 'string' || req.query.graphPolicy.length > 1024) throw new LocalOperationError('operation-options-invalid', 400);
        try { graphPolicy = JSON.parse(req.query.graphPolicy); } catch { throw new LocalOperationError('operation-options-invalid', 400); }
      }
      let composition: unknown;
      if (req.query.composition !== undefined) {
        if (typeof req.query.composition !== 'string' || req.query.composition.length > 1024) throw new LocalOperationError('operation-options-invalid', 400);
        try { composition = JSON.parse(req.query.composition); } catch { throw new LocalOperationError('operation-options-invalid', 400); }
      }
      let publicRdf: unknown;
      if (req.query.publicRdf !== undefined) {
        if (typeof req.query.publicRdf !== 'string' || req.query.publicRdf.length > 1024) throw new LocalOperationError('operation-options-invalid', 400);
        try { publicRdf = JSON.parse(req.query.publicRdf); } catch { throw new LocalOperationError('operation-options-invalid', 400); }
      }
      res.json(await operations.preview(req.params.jobId, req.query.kind as LocalOperationKind, graphPolicy, composition, publicRdf));
    } catch (error) { fail(res, error); }
  });
  app.get('/api/jobs/:jobId/operations/:operationId', requireMinimumRole('auditor'), (req, res) => {
    res.set('Cache-Control', 'no-store'); try { res.json(operations.get(req.params.jobId, req.params.operationId)); } catch (error) { fail(res, error); }
  });
  app.post('/api/jobs/:jobId/operations', requireAnyRole(['data-steward']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const result = await operations.submit(req.params.jobId, req.body, getAuthenticatedActor(req));
      res.location(`/api/jobs/${req.params.jobId}/operations/${result.record.operationId}`).status(result.reused ? 200 : 202).json(result);
    } catch (error) { fail(res, error); }
  });
  app.post('/api/jobs/:jobId/operations/:operationId/stop', requireAnyRole(['data-steward']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const result = await operations.stop(req.params.jobId, req.params.operationId, req.body, getAuthenticatedActor(req));
      res.location(`/api/jobs/${req.params.jobId}/operations/${req.params.operationId}`).status(result.reused || result.record.phase !== 'running' ? 200 : 202).json(result);
    } catch (error) { fail(res, error); }
  });
  app.post('/api/jobs/:jobId/operations/:operationId/cancel', requireAnyRole(['data-steward']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(await operations.cancel(req.params.jobId, req.params.operationId, req.body.revision, req.body.actor, req.body.rationale, getAuthenticatedActor(req))); }
    catch (error) { fail(res, error); }
  });
  app.post('/api/jobs/:jobId/operations/:operationId/acknowledge', requireAnyRole(['data-steward']), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(await operations.acknowledge(req.params.jobId, req.params.operationId, req.body.revision, req.body.actor, req.body.rationale, req.body.confirmed, getAuthenticatedActor(req))); }
    catch (error) { fail(res, error); }
  });
}
