import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRetainedCollectionSelection, isRetainedCollectionPreview, isRetainedCollectionRequest, isRetainedCollectionReceipt,
  isRetainedCollectionDetail, isRetainedCollectionHistory, isRetainedCollectionAttempt, type RetainedCollectionPreview, type RetainedCollectionReceipt } from './rdfCollectionRetention.js';
import { workbenchDraftJson } from './workbenchDrafts.js';
import { createOpenApiSpec } from './openApiDocumentation.js';
const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222', hash = 'a'.repeat(64);
const entries = [{ jobId: a, revision: hash, receiptSha256: hash }, { jobId: b, revision: hash, receiptSha256: hash }];
const preview: RetainedCollectionPreview = { schemaVersion: 'sodpub-rdf-collection-retention-preview-1', revision: hash, entries,
  format: 'sodpub-rdf-multi-anchor-collection-1', collectionSha256: hash, manifestSha256: hash, bytes: 10000,
  semantics: { sourceStatus: 'historical-not-revalidated', approval: 'not-granted', graphMerge: 'not-performed', signature: 'not-provided' } };
const receipt: RetainedCollectionReceipt = { schemaVersion: 'sodpub-rdf-collection-receipt-1', collectionId: a, createdAt: '2026-10-22T12:00:00.000Z',
  title: 'Evidence collection', actor: 'Curator', rationale: 'Retain originals', identityMode: 'local', requestSha256: hash, preview, retention: 'application-append-only' };

test('retention guards accept canonical JSON round trips and retain exact distinct historical selections', () => {
  const request = { collectionId: a, title: receipt.title, actor: receipt.actor, rationale: receipt.rationale, entries, previewRevision: hash, confirmed: true };
  for (const value of [preview, JSON.parse(workbenchDraftJson(preview))]) assert.ok(isRetainedCollectionPreview(value));
  assert.ok(isRetainedCollectionReceipt(JSON.parse(workbenchDraftJson(receipt)))); assert.ok(isRetainedCollectionRequest(JSON.parse(workbenchDraftJson(request))));
  assert.deepEqual(normalizeRetainedCollectionSelection([...entries].reverse()), entries);
  assert.throws(() => normalizeRetainedCollectionSelection([entries[0], entries[0]]));
  assert.equal(isRetainedCollectionRequest({ ...request, extra: true }), false);
  assert.equal(isRetainedCollectionPreview({ ...preview, entries: [...entries].reverse() }), false);
  assert.equal(isRetainedCollectionPreview({ ...preview, format: 'sodpub-rdf-collection-1' }), false);
  assert.equal(isRetainedCollectionPreview({ ...preview, bytes: 32 * 1024 * 1024 + 1 }), false);
  assert.equal(isRetainedCollectionPreview({ ...preview, semantics: { ...preview.semantics, approval: 'granted' } }), false);
});
test('retention identities distinguish original authenticated producers from asserted labels', () => {
  const person = { schemaVersion: 'sodpub-verified-actor-1', principalId: a, credentialId: b, displayName: 'Steward', roles: ['data-steward'], authenticatedAt: receipt.createdAt };
  assert.equal(isRetainedCollectionReceipt({ ...receipt, identityMode: 'principals' }), false);
  assert.equal(isRetainedCollectionReceipt({ ...receipt, verifiedActor: person }), false);
  assert.ok(isRetainedCollectionReceipt({ ...receipt, actor: 'principal:' + a, identityMode: 'principals', verifiedActor: person }));
  assert.equal(isRetainedCollectionReceipt({ ...receipt, identityMode: 'principals', verifiedActor: person }), false);
});
test('bounded history and attempt guards never turn damaged or incomplete records into verified collections', () => {
  const detail = { schemaVersion: 'sodpub-rdf-collection-detail-1', receipt, receiptSha256: hash };
  assert.ok(isRetainedCollectionDetail(detail));
  const attempt = { schemaVersion: 'sodpub-rdf-collection-attempt-1', collectionId: a, state: 'partial-complete', detail };
  assert.ok(isRetainedCollectionAttempt(attempt));
  assert.equal(isRetainedCollectionAttempt({ ...attempt, detail: null }), false);
  assert.equal(isRetainedCollectionAttempt({ ...attempt, collectionId: b }), false);
  assert.equal(isRetainedCollectionAttempt({ ...attempt, state: 'partial-incomplete' }), false);
  const history = { schemaVersion: 'sodpub-rdf-collection-history-1', observedAt: receipt.createdAt, limit: 20, entries: [{ collectionId: a, status: 'damaged' }], incomplete: [b] };
  assert.ok(isRetainedCollectionHistory(history));
  assert.equal(isRetainedCollectionHistory({ ...history, incomplete: [a] }), false);
  assert.equal(isRetainedCollectionHistory({ ...history, entries: [{ collectionId: a, status: 'verified' }] }), false);
});

test('OpenAPI connects retained collection selection, typed history and receipt-pinned binary downloads', () => {
  const spec = createOpenApiSpec();
  type Operation = { requestBody: { content: Record<string, { schema: Record<string, unknown> }> };
    responses: Record<string, { content: Record<string, { schema: Record<string, unknown> }> }>;
    parameters: { name: string; required: boolean }[] };
  const paths = spec.paths as Record<string, Record<string, Operation>>;
  assert.equal(paths['/api/rdf-collections/preview'].post.requestBody.content['application/json'].schema.additionalProperties, false);
  assert.equal(paths['/api/rdf-collections'].post.requestBody.content['application/json'].schema.$ref, '#/components/schemas/RetainedCollectionRequest');
  assert.equal(paths['/api/rdf-collections'].get.responses['200'].content['application/json'].schema.$ref, '#/components/schemas/RetainedCollectionHistory');
  const download = paths['/api/rdf-collections/{collectionId}/download'].get;
  assert.ok(download.responses['200'].content['application/zip']);
  assert.ok(download.parameters.some((parameter: { name: string; required: boolean }) => parameter.name === 'receiptSha256' && parameter.required));
  assert.ok(Object.hasOwn(paths['/api/rdf-collections/{collectionId}/finalize'].post.requestBody.content['application/json'].schema.properties as Record<string, unknown>, 'requestSha256'));
  assert.ok(spec.components.schemas.RetainedCollectionAttempt);
});
