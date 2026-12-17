import type { Express, Response } from 'express';
import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import { principalActor, createComposedRdfBundle, ComposedRdfBundleError, COMPOSED_RDF_BUNDLE_VERSION, createRdfCollection,
  normalizeRdfCollectionSelection, normalizeRdfMultiAnchorCollectionSelection, createRdfMultiAnchorCollection,
  RDF_COLLECTION_LIMITS, type ComposedRdfRetainedResult } from '@sodpub/core';
import { archiveDigest } from '../archivalFiles.js';
import { getAuthenticatedActor, requireAnyRole } from '../auth.js';
import { ComposedRdfError, previewComposedRdf, downloadComposedRdf, composedRdfFailure } from '../composedRdf.js';
import { retainComposedRdf, readComposedRdfHistory, readRetainedComposedRdf } from '../composedRdfRetention.js';
import { inspectComposedRdfDependencies } from '../composedRdfDependencies.js';

const fail = (res: Response, error: unknown) => { if (sendSemanticComputationAdmissionFailure(error, res)) return; const failure = composedRdfFailure(error); res.status(failure.status).json({ error: failure.code, ...(failure.jobId ? { jobId: failure.jobId } : {}) }); };
type Audit = { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> };
export function registerComposedRdfRoutes(app: Express, deps: { dataDir: string; audit: Audit }) {
  for (const multiAnchor of [false, true]) app.post(multiAnchor ? '/api/composed-rdf/collection' : '/api/jobs/:jobId/composed-rdf/collection', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      let input = req.body;
      const principal = getAuthenticatedActor(req);
      if (principal && input && typeof input === 'object' && !Array.isArray(input) && Object.hasOwn(input, 'actor')) {
        if (input.actor !== principalActor(principal)) throw new ComposedRdfError('composed-identity-context-invalid', 403);
        const { actor: _boundActor, ...readInput } = input; input = readInput;
      }
      if (!input || typeof input !== 'object' || Array.isArray(input) || input.confirmed !== true
        || Object.keys(input).some(key => !['entries', 'confirmed'].includes(key)) || multiAnchor && Object.keys(req.query).length) throw new ComposedRdfError('composed-collection-selection-invalid', 422);
      let selection;
      try { selection = multiAnchor ? normalizeRdfMultiAnchorCollectionSelection(input.entries) : normalizeRdfCollectionSelection(input.entries); }
      catch { throw new ComposedRdfError('composed-collection-selection-invalid', 422); }
      const bundles: Uint8Array[] = []; let total = 0;
      for (const entry of selection) {
        const jobId = 'jobId' in entry && typeof entry.jobId === 'string' ? entry.jobId : req.params.jobId;
        const retained = await readRetainedComposedRdf(deps.dataDir, jobId, entry.revision, entry.receiptSha256, true);
        const bundle = await createComposedRdfBundle(retained.nquads!, retained.observation, retained.receiptBytes, archiveDigest);
        total += bundle.bytes.length;
        if (total > RDF_COLLECTION_LIMITS.bytes) throw new ComposedRdfBundleError('bundle-limit');
        bundles.push(bundle.bytes);
      }
      const collection = await (multiAnchor ? createRdfMultiAnchorCollection : createRdfCollection)(bundles, archiveDigest);
      res.set({ 'Content-Type': 'application/zip', 'Content-Length': String(collection.bytes.length),
        'Content-Disposition': 'attachment; filename="sodpub-rdf-' + (multiAnchor ? 'multi-anchor-' : 'collection-') + collection.inspection.collectionSha256.slice(0, 12) + '.zip"',
        'X-SODPUB-Collection-SHA256': collection.inspection.collectionSha256,
        'X-SODPUB-Collection-Manifest-SHA256': collection.inspection.manifestSha256,
        'X-SODPUB-Collection-Version': collection.inspection.manifest.schemaVersion,
        'X-SODPUB-Composition-Source-Status': 'historical-not-revalidated',
        'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Collection-SHA256, X-SODPUB-Collection-Manifest-SHA256, X-SODPUB-Collection-Version, X-SODPUB-Composition-Source-Status' }).send(Buffer.from(collection.bytes));
    } catch (error) { fail(res, error instanceof ComposedRdfBundleError ? new ComposedRdfError(error.code, error.code === 'bundle-limit' ? 413 : 503) : error); }
  });
  app.get('/api/jobs/:jobId/composed-rdf/dependencies', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      if (Object.keys(req.query).some(key => key !== 'jobIds')) throw new ComposedRdfError('composed-dependency-selection-invalid');
      res.json(await inspectComposedRdfDependencies(deps.dataDir, req.params.jobId, req.query.jobIds));
    } catch (error) { fail(res, error); }
  });
  for (const action of ['preview', 'download'] as const) app.post('/api/jobs/:jobId/composed-rdf/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      let input = req.body;
      const principal = getAuthenticatedActor(req);
      // Personal middleware supplies a root actor on every POST. It is transport identity, not an inspection decision.
      if (principal && input && typeof input === 'object' && !Array.isArray(input) && Object.hasOwn(input, 'actor')) {
        if (input.actor !== principalActor(principal)) throw new ComposedRdfError('composed-identity-context-invalid', 403);
        const { actor: _boundActor, ...readInput } = input; input = readInput;
      }
      if (action === 'preview') { res.json(await previewComposedRdf(deps.dataDir, req.params.jobId, input)); return; }
      const result = await downloadComposedRdf(deps.dataDir, req.params.jobId, input);
      res.set({ 'Content-Type': 'application/n-quads; charset=utf-8', 'Content-Length': String(result.output.length),
        'Content-Disposition': 'attachment; filename="sodpub-composed-' + result.preview.revision.slice(0, 12) + '.nq"',
        'X-SODPUB-Composition-Revision': result.preview.revision, 'X-SODPUB-Composition-SHA256': result.preview.nquadsSha256,
        'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Composition-Revision, X-SODPUB-Composition-SHA256' }).send(result.output);
    } catch (error) { fail(res, error); }
  });
  app.post('/api/jobs/:jobId/composed-rdf/exports', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      const retained = await retainComposedRdf(deps.dataDir, req.params.jobId, req.body, getAuthenticatedActor(req));
      let auditRecorded: boolean | null = retained.alreadyRetained ? null : false;
      if (!retained.alreadyRetained) {
        try {
          await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: 'composed_rdf.retained', payload: { revision: retained.entry.revision,
            jobIds: retained.entry.jobIds, nquadsSha256: retained.entry.nquadsSha256, receiptSha256: retained.entry.receiptSha256,
            actor: retained.receipt.actor, verifiedActor: retained.receipt.verifiedActor ?? null } });
          auditRecorded = true;
        } catch { /* A committed composition is not written again because separate audit delivery failed. */ }
      }
      const result: ComposedRdfRetainedResult = { schemaVersion: 'sodpub-composed-rdf-retained-1', jobId: req.params.jobId,
        entry: retained.entry, alreadyRetained: retained.alreadyRetained, auditRecorded };
      res.json(result);
    } catch (error) { fail(res, error); }
  });
  app.get('/api/jobs/:jobId/composed-rdf/exports', requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try { res.json(await readComposedRdfHistory(deps.dataDir, req.params.jobId)); } catch (error) { fail(res, error); }
  });
  for (const action of ['download', 'observation', 'receipt', 'bundle'] as const) app.get('/api/jobs/:jobId/composed-rdf/exports/:revision/' + action, requireAnyRole(['data-steward', 'admin']), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    try {
      const retained = await readRetainedComposedRdf(deps.dataDir, req.params.jobId, req.params.revision, req.query.receiptSha256, action === 'download' || action === 'bundle');
      if (action === 'bundle') {
        const bundle = await createComposedRdfBundle(retained.nquads!, retained.observation, retained.receiptBytes, archiveDigest);
        res.set({ 'Content-Type': 'application/zip', 'Content-Length': String(bundle.bytes.length),
          'Content-Disposition': 'attachment; filename="sodpub-composed-' + retained.entry.revision.slice(0, 12) + '-' + retained.entry.receiptSha256.slice(0, 12) + '.zip"',
          'X-SODPUB-Composition-Revision': retained.entry.revision, 'X-SODPUB-Composition-SHA256': bundle.inspection.bundleSha256,
          'X-SODPUB-Composition-Receipt-SHA256': retained.entry.receiptSha256, 'X-SODPUB-Composition-Source-Status': 'historical-not-revalidated',
          'X-SODPUB-Composition-Bundle-Version': COMPOSED_RDF_BUNDLE_VERSION,
          'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Composition-Revision, X-SODPUB-Composition-SHA256, X-SODPUB-Composition-Receipt-SHA256, X-SODPUB-Composition-Source-Status, X-SODPUB-Composition-Bundle-Version' }).send(Buffer.from(bundle.bytes));
        return;
      }
      const bytes = action === 'download' ? retained.nquads! : action === 'receipt' ? retained.receiptBytes : retained.observation;
      const sha256 = action === 'download' ? retained.entry.nquadsSha256 : action === 'receipt' ? retained.entry.receiptSha256 : retained.entry.observationSha256;
      res.set({ 'Content-Type': (action === 'download' ? 'application/n-quads' : 'application/json') + '; charset=utf-8', 'Content-Length': String(bytes.length),
        'Content-Disposition': 'attachment; filename="sodpub-composed-' + action + '-' + retained.entry.revision.slice(0, 12) + (action === 'download' ? '.nq' : '.json') + '"',
        'X-SODPUB-Composition-Revision': retained.entry.revision, 'X-SODPUB-Composition-SHA256': sha256,
        'X-SODPUB-Composition-Receipt-SHA256': retained.entry.receiptSha256, 'X-SODPUB-Composition-Source-Status': 'historical-not-revalidated',
        'Access-Control-Expose-Headers': 'Content-Length, Content-Disposition, X-SODPUB-Composition-Revision, X-SODPUB-Composition-SHA256, X-SODPUB-Composition-Receipt-SHA256, X-SODPUB-Composition-Source-Status' }).send(bytes);
    } catch (error) { fail(res, error instanceof ComposedRdfBundleError ? new ComposedRdfError(error.code, error.code === 'bundle-limit' ? 413 : 503) : error); }
  });
}
