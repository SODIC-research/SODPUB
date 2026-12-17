import type { Express, Response } from 'express';
import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import { principalActor, ComposedRdfBundleError, type RetainedCollectionResult } from '@sodpub/core';
import { getAuthenticatedActor, requireAnyRole } from '../auth.js';
import { composedRdfFailure } from '../composedRdf.js';
import { RdfCollectionRetentionError, prepareRetainedCollection, retainRdfCollection, readRdfCollectionHistory,
  readRdfCollection, inspectRdfCollectionAttempt, finalizeRdfCollectionAttempt } from '../rdfCollectionRetention.js';

type Audit = { recordEvent(event: { eventType: string; payload?: Record<string, unknown> }): Promise<unknown> };
export function registerRdfCollectionRetentionRoutes(app: Express, { dataDir, audit }: { dataDir: string; audit: Audit }) {
  const role = requireAnyRole(['data-steward', 'admin']);
  const fail = (res: Response, e: unknown) => {
    if (sendSemanticComputationAdmissionFailure(e, res)) return;
    const failure = e instanceof RdfCollectionRetentionError ? { code: e.code, status: e.status }
      : e instanceof ComposedRdfBundleError ? { code: 'collection-package-invalid', status: e.code === 'bundle-limit' ? 413 : 503 } : composedRdfFailure(e);
    res.status(failure.status).json({ error: failure.code });
  };
  const common = (res: Response) => { res.set('Cache-Control', 'no-store').vary('Authorization'); };
  app.post('/api/rdf-collections/preview', role, async (req, res) => {
    common(res);
    try {
      const { actor, ...input } = req.body ?? {}, principal = getAuthenticatedActor(req);
      if (Object.keys(req.query).length || Object.keys(input).length !== 1 || !Object.hasOwn(input, 'entries')
        || actor !== undefined && (!principal || actor !== principalActor(principal))) throw new RdfCollectionRetentionError('collection-selection-invalid', 422);
      res.json((await prepareRetainedCollection(dataDir, input.entries)).preview);
    } catch (e) { fail(res, e); }
  });
  for (const action of ['retain', 'finalize'] as const) app.post(action === 'retain' ? '/api/rdf-collections' : '/api/rdf-collections/:collectionId/finalize', role, async (req, res) => {
    common(res);
    try {
      if (Object.keys(req.query).length) throw new RdfCollectionRetentionError('collection-request-invalid', 422);
      const principal = getAuthenticatedActor(req);
      const result = action === 'retain' ? await retainRdfCollection(dataDir, req.body, principal) : await finalizeRdfCollectionAttempt(dataDir, req.params.collectionId, req.body, principal);
      let auditRecorded: boolean | null = result.alreadyRetained ? null : false;
      if (!result.alreadyRetained) try {
        await audit.recordEvent({ eventType: action === 'retain' ? 'rdf_collection.retained' : 'rdf_collection.finalized', payload: {
          collectionId: result.receipt.collectionId, receiptSha256: result.receiptSha256, collectionSha256: result.receipt.preview.collectionSha256,
          requestSha256: result.receipt.requestSha256, actor: action === 'finalize' && 'actor' in result ? result.actor : result.receipt.actor,
          rationale: action === 'finalize' && 'rationale' in result ? result.rationale : result.receipt.rationale,
          verifiedActor: principal ?? null, originalProducer: result.receipt.actor, anchorJobIds: [...new Set(result.receipt.preview.entries.map(entry => entry.jobId))] } });
        auditRecorded = true;
      } catch { /* A committed record stays committed if separate audit retention fails. */ }
      const body: RetainedCollectionResult = { schemaVersion: 'sodpub-rdf-collection-retained-1', receipt: result.receipt,
        receiptSha256: result.receiptSha256, alreadyRetained: result.alreadyRetained, auditRecorded };
      res.json(body);
    } catch (e) { fail(res, e); }
  });
  app.get('/api/rdf-collections', role, async (req, res) => {
    common(res);
    try { if (Object.keys(req.query).length) throw new RdfCollectionRetentionError('collection-request-invalid', 422); res.json(await readRdfCollectionHistory(dataDir)); }
    catch (e) { fail(res, e); }
  });
  app.get('/api/rdf-collections/:collectionId/attempt', role, async (req, res) => {
    common(res);
    try { if (Object.keys(req.query).length) throw new RdfCollectionRetentionError('collection-request-invalid', 422); res.json(await inspectRdfCollectionAttempt(dataDir, req.params.collectionId)); }
    catch (e) { fail(res, e); }
  });
  for (const action of ['detail', 'download', 'receipt'] as const) app.get('/api/rdf-collections/:collectionId' + (action === 'detail' ? '' : '/' + action), role, async (req, res) => {
    common(res);
    try {
      if (Object.keys(req.query).some(key => action === 'detail' || key !== 'receiptSha256') || action !== 'detail' && typeof req.query.receiptSha256 !== 'string') throw new RdfCollectionRetentionError('collection-reference-invalid', 422);
      const result = await readRdfCollection(dataDir, req.params.collectionId, action === 'detail' ? undefined : req.query.receiptSha256);
      if (action === 'detail') { res.json(result.detail); return; }
      if (action === 'receipt') { res.json(result.detail.receipt); return; }
      const receipt = result.detail.receipt;
      res.set({ 'Content-Type': 'application/zip', 'Content-Length': String(result.bytes.length),
        'Content-Disposition': 'attachment; filename="sodpub-rdf-collection-' + receipt.collectionId + '.zip"',
        'X-SODPUB-Collection-SHA256': receipt.preview.collectionSha256, 'X-SODPUB-Collection-Manifest-SHA256': receipt.preview.manifestSha256,
        'X-SODPUB-Collection-Version': receipt.preview.format, 'X-SODPUB-Collection-Id': receipt.collectionId,
        'X-SODPUB-Collection-Receipt-SHA256': result.detail.receiptSha256, 'X-SODPUB-Composition-Source-Status': 'historical-not-revalidated',
        'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Collection-SHA256, X-SODPUB-Collection-Manifest-SHA256, X-SODPUB-Collection-Version, X-SODPUB-Collection-Id, X-SODPUB-Collection-Receipt-SHA256, X-SODPUB-Composition-Source-Status' }).send(result.bytes);
    } catch (e) { fail(res, e); }
  });
}
