import path from 'node:path';
import { lstat, mkdir, open, readdir, realpath, rename } from 'node:fs/promises';
import { createComposedRdfBundle, createRdfCollection, createRdfMultiAnchorCollection, inspectPortableRdfCollection,
  RDF_COLLECTION_LIMITS, RDF_COLLECTION_RETENTION_LIMITS as limits, workbenchDraftJson,
  normalizeRetainedCollectionSelection, retainedCollectionPreviewInput, retainedCollectionIntent,
  isRetainedCollectionPreview, isRetainedCollectionRequest, isRetainedCollectionReceipt, isRetainedCollectionHistory,
  isVerifiedActor, principalActor, type VerifiedActor, type RetainedCollectionRequest, type RetainedCollectionPreview,
  type RetainedCollectionReceipt, type RetainedCollectionDetail, type RetainedCollectionHistory, type RetainedCollectionAttempt } from '@sodpub/core';
import { archiveDigest, requireArchiveDirectory, validArchiveDigest as hash, validArchiveId as uuid } from './archivalFiles.js';
import { readRetainedComposedRdf } from './composedRdfRetention.js';
import { withMetadataLock } from './metadataMutation.js';
import { authMode } from './auth.js';

export class RdfCollectionRetentionError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
const error = (code: string, status = 409): never => { throw new RdfCollectionRetentionError(code, status); };
const missing = (e: unknown) => (e as NodeJS.ErrnoException)?.code === 'ENOENT';
const encode = (value: unknown) => Buffer.from(workbenchDraftJson(value), 'utf8');
const partialId = (name: string) => name.startsWith('.partial-') && uuid(name.slice(9)) ? name.slice(9) : null;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function collectionSelection(value: unknown) {
  try { return normalizeRetainedCollectionSelection(value); } catch { return error('collection-selection-invalid', 422); }
}
function identity(actor: unknown, principal?: VerifiedActor) {
  if (typeof actor !== 'string' || !actor.trim() || actor.trim().length > 200) return error('collection-identity-invalid', 422);
  if (authMode() === 'principals' ? !principal || !isVerifiedActor(principal) || actor.trim() !== principalActor(principal) : principal !== undefined) return error('collection-identity-invalid', 403);
  return actor.trim();
}
export function collectionRequest(input: unknown, principal?: VerifiedActor): RetainedCollectionRequest {
  if (!object(input)) return error('collection-request-invalid', 422);
  const normalized = { ...input, entries: collectionSelection(input.entries), actor: identity(input.actor, principal),
    title: typeof input.title === 'string' ? input.title.trim() : input.title, rationale: typeof input.rationale === 'string' ? input.rationale.trim() : input.rationale };
  if (!isRetainedCollectionRequest(normalized)) return error('collection-request-invalid', 422);
  return normalized;
}
const requestFrom = (receipt: RetainedCollectionReceipt): RetainedCollectionRequest => ({ collectionId: receipt.collectionId, entries: receipt.preview.entries,
  previewRevision: receipt.preview.revision, title: receipt.title, actor: receipt.actor, rationale: receipt.rationale, confirmed: true });
const requestHash = (request: RetainedCollectionRequest, mode: RetainedCollectionReceipt['identityMode'], principalId?: string) => archiveDigest(encode(retainedCollectionIntent(request, mode, principalId)));
async function paths(dataDir: string) {
  const root = await realpath(dataDir); await requireArchiveDirectory(root);
  return { root, directory: path.join(root, '.rdf-collections') };
}
async function store(directory: string, create = false) {
  if (create) await mkdir(directory, { mode: 0o700 }).catch(e => { if (e.code !== 'EEXIST') throw e; });
  try { if (await requireArchiveDirectory(directory) !== directory) return error('collection-store-unsafe', 503); }
  catch (e) { if (!create && missing(e)) return []; throw e; }
  const entries = await readdir(directory, { withFileTypes: true });
  if (entries.length > limits.entries) return error('collection-store-limit', 413);
  if (entries.some(entry => !uuid(entry.name) && !partialId(entry.name))) return error('collection-store-invalid', 503);
  if (new Set(entries.map(entry => partialId(entry.name) ?? entry.name)).size !== entries.length) return error('collection-store-collision', 503);
  return entries;
}
async function bytes(file: string, maximum: number) {
  const link = await lstat(file);
  if (!link.isFile() || link.isSymbolicLink() || link.size > maximum) return error('collection-file-invalid', 503);
  const handle = await open(file, 'r');
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.size > maximum || before.ino !== link.ino || before.dev !== link.dev) return error('collection-file-changed', 503);
    const buffer = Buffer.alloc(before.size + 1); let offset = 0;
    while (offset < buffer.length) { const read = await handle.read(buffer, offset, buffer.length - offset, offset); if (!read.bytesRead) break; offset += read.bytesRead; }
    const after = await handle.stat(), current = await lstat(file);
    if (offset !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || current.isSymbolicLink()
      || current.ino !== before.ino || current.dev !== before.dev || current.size !== before.size) return error('collection-file-changed', 503);
    return buffer.subarray(0, offset);
  } finally { await handle.close(); }
}
function previewOf(inspection: Parameters<typeof retainedCollectionPreviewInput>[0]): RetainedCollectionPreview {
  const input = retainedCollectionPreviewInput(inspection);
  const preview = { schemaVersion: 'sodpub-rdf-collection-retention-preview-1', revision: archiveDigest(encode(input)), ...input };
  if (!isRetainedCollectionPreview(preview)) return error('collection-preview-invalid', 503);
  return preview;
}
export async function prepareRetainedCollection(dataDir: string, input: unknown) {
  const selection = collectionSelection(input), bundles: Uint8Array[] = []; let total = 0;
  for (const entry of selection) {
    const original = await readRetainedComposedRdf(dataDir, entry.jobId, entry.revision, entry.receiptSha256, true);
    const bundle = await createComposedRdfBundle(original.nquads!, original.observation, original.receiptBytes, archiveDigest);
    total += bundle.bytes.length;
    if (total > RDF_COLLECTION_LIMITS.bytes) return error('collection-size-limit', 413);
    bundles.push(bundle.bytes);
  }
  const collection = await (new Set(selection.map(entry => entry.jobId)).size === 1 ? createRdfCollection : createRdfMultiAnchorCollection)(bundles, archiveDigest);
  const preview = previewOf(collection.inspection);
  if (workbenchDraftJson(preview.entries) !== workbenchDraftJson(selection)) return error('collection-preview-invalid', 503);
  return { preview, bytes: Buffer.from(collection.bytes) };
}
async function snapshot(directory: string, collectionId: string, source = path.join(directory, collectionId)) {
  if (await requireArchiveDirectory(source) !== source) return error('collection-snapshot-unsafe', 503);
  const entries = await readdir(source, { withFileTypes: true });
  if (entries.length !== 2 || entries.some(entry => !entry.isFile() || entry.isSymbolicLink() || !['receipt.json', 'collection.zip'].includes(entry.name))) return error('collection-snapshot-incomplete', 503);
  const raw = await bytes(path.join(source, 'receipt.json'), limits.receiptBytes);
  const envelope: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  if (!object(envelope) || Object.keys(envelope).length !== 3 || envelope.schemaVersion !== 'sodpub-rdf-collection-store-1'
    || !isRetainedCollectionReceipt(envelope.receipt) || !hash(envelope.receiptSha256) || !raw.equals(encode(envelope))) return error('collection-receipt-invalid', 503);
  const receipt = envelope.receipt, receiptSha256 = archiveDigest(encode(receipt));
  if (receipt.collectionId !== collectionId || receiptSha256 !== envelope.receiptSha256
    || requestHash(requestFrom(receipt), receipt.identityMode, receipt.verifiedActor?.principalId) !== receipt.requestSha256) return error('collection-receipt-invalid', 503);
  const zip = await bytes(path.join(source, 'collection.zip'), RDF_COLLECTION_LIMITS.bytes);
  const inspection = await inspectPortableRdfCollection(zip, archiveDigest, receipt.preview.collectionSha256);
  if (workbenchDraftJson(previewOf(inspection)) !== workbenchDraftJson(receipt.preview)) return error('collection-snapshot-changed', 503);
  const detail: RetainedCollectionDetail = { schemaVersion: 'sodpub-rdf-collection-detail-1', receipt, receiptSha256 };
  return { detail, bytes: zip };
}
async function writeOnce(file: string, value: Buffer) {
  const handle = await open(file, 'wx', 0o600);
  try { await handle.writeFile(value); await handle.sync(); } finally { await handle.close(); }
}
export async function retainRdfCollection(dataDir: string, input: unknown, principal?: VerifiedActor) {
  const request = collectionRequest(input, principal), { directory } = await paths(dataDir);
  const digest = requestHash(request, authMode(), principal?.principalId);
  const prior = async () => {
    const entries = await store(directory);
    if (entries.some(entry => partialId(entry.name) === request.collectionId)) return error('collection-attempt-incomplete');
    if (!entries.some(entry => entry.name === request.collectionId)) return null;
    const existing = await snapshot(directory, request.collectionId);
    if (existing.detail.receipt.requestSha256 !== digest) return error('collection-request-conflict');
    return { ...existing.detail, alreadyRetained: true };
  };
  const existing = await withMetadataLock(directory, prior);
  if (existing) return existing;
  // Historical pinned copies are prepared outside the global store lock, with per-anchor read locks.
  const prepared = await prepareRetainedCollection(dataDir, request.entries);
  if (prepared.preview.revision !== request.previewRevision) return error('collection-preview-changed');
  return withMetadataLock(directory, async () => {
    const raced = await prior(); if (raced) return raced;
    const entries = await store(directory, true);
    if (entries.length >= limits.entries) return error('collection-store-limit', 413);
    const receipt: RetainedCollectionReceipt = { schemaVersion: 'sodpub-rdf-collection-receipt-1', collectionId: request.collectionId,
      createdAt: new Date().toISOString(), title: request.title, actor: request.actor, rationale: request.rationale,
      identityMode: authMode(), ...(principal ? { verifiedActor: principal } : {}), requestSha256: digest, preview: prepared.preview, retention: 'application-append-only' };
    if (!isRetainedCollectionReceipt(receipt)) return error('collection-receipt-invalid', 503);
    const envelope = encode({ schemaVersion: 'sodpub-rdf-collection-store-1', receiptSha256: archiveDigest(encode(receipt)), receipt });
    if (envelope.length > limits.receiptBytes) return error('collection-receipt-limit', 413);
    const attempt = path.join(directory, '.partial-' + request.collectionId);
    await mkdir(attempt, { mode: 0o700 });
    // Never overwrite, delete, replay or auto-finalize a partial attempt.
    await writeOnce(path.join(attempt, 'collection.zip'), prepared.bytes);
    await writeOnce(path.join(attempt, 'receipt.json'), envelope);
    await snapshot(directory, request.collectionId, attempt);
    await rename(attempt, path.join(directory, request.collectionId));
    return { ...(await snapshot(directory, request.collectionId)).detail, alreadyRetained: false };
  });
}
export async function readRdfCollectionHistory(dataDir: string): Promise<RetainedCollectionHistory> {
  const { directory } = await paths(dataDir);
  return withMetadataLock(directory, async () => {
    const result: RetainedCollectionHistory = { schemaVersion: 'sodpub-rdf-collection-history-1', observedAt: new Date().toISOString(), limit: limits.entries, entries: [], incomplete: [] };
    for (const entry of await store(directory)) {
      const partial = partialId(entry.name); if (partial) { result.incomplete.push(partial); continue; }
      try {
        const { detail } = await snapshot(directory, entry.name), receipt = detail.receipt;
        result.entries.push({ collectionId: receipt.collectionId, status: 'verified', title: receipt.title, actor: receipt.actor,
          identity: receipt.verifiedActor ? 'authenticated' : 'asserted', createdAt: receipt.createdAt, receiptSha256: detail.receiptSha256, preview: receipt.preview });
      } catch { result.entries.push({ collectionId: entry.name, status: 'damaged' }); }
    }
    result.entries.sort((a, b) => a.collectionId < b.collectionId ? -1 : a.collectionId > b.collectionId ? 1 : 0); result.incomplete.sort();
    if (!isRetainedCollectionHistory(result) || encode(result).length > limits.historyBytes) return error('collection-history-invalid', 503);
    return result;
  });
}
export async function readRdfCollection(dataDir: string, collectionId: string, pin?: unknown) {
  if (!uuid(collectionId) || pin !== undefined && !hash(pin)) return error('collection-reference-invalid', 422);
  const { directory } = await paths(dataDir);
  return withMetadataLock(directory, async () => {
    const entries = await store(directory);
    if (entries.some(entry => partialId(entry.name) === collectionId)) return error('collection-attempt-incomplete');
    if (!entries.some(entry => entry.name === collectionId)) return error('collection-not-found', 404);
    const result = await snapshot(directory, collectionId);
    if (pin !== undefined && result.detail.receiptSha256 !== pin) return error('collection-receipt-changed');
    return result;
  });
}
export async function inspectRdfCollectionAttempt(dataDir: string, collectionId: string): Promise<RetainedCollectionAttempt> {
  if (!uuid(collectionId)) return error('collection-reference-invalid', 422);
  const { directory } = await paths(dataDir);
  return withMetadataLock(directory, async () => {
    const entries = await store(directory), partial = entries.some(entry => partialId(entry.name) === collectionId), complete = entries.some(entry => entry.name === collectionId);
    const base = { schemaVersion: 'sodpub-rdf-collection-attempt-1' as const, collectionId };
    if (!partial && !complete) return { ...base, state: 'absent', detail: null };
    try { return { ...base, state: partial ? 'partial-complete' : 'retained', detail: (await snapshot(directory, collectionId, path.join(directory, (partial ? '.partial-' : '') + collectionId))).detail }; }
    catch { return { ...base, state: partial ? 'partial-incomplete' : 'damaged', detail: null }; }
  });
}
export async function finalizeRdfCollectionAttempt(dataDir: string, collectionId: string, input: unknown, principal?: VerifiedActor) {
  if (!uuid(collectionId) || !object(input) || Object.keys(input).length !== 5 || input.confirmed !== true || !hash(input.receiptSha256)
    || !hash(input.requestSha256) || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.trim().length > 2000) return error('collection-finalization-invalid', 422);
  const actor = identity(input.actor, principal), rationale = input.rationale.trim(), { directory } = await paths(dataDir);
  return withMetadataLock(directory, async () => {
    const entries = await store(directory), committed = entries.some(entry => entry.name === collectionId);
    if (!committed && !entries.some(entry => partialId(entry.name) === collectionId)) return error('collection-not-found', 404);
    const source = path.join(directory, (committed ? '' : '.partial-') + collectionId), checked = await snapshot(directory, collectionId, source);
    if (checked.detail.receiptSha256 !== input.receiptSha256 || checked.detail.receipt.requestSha256 !== input.requestSha256) return error('collection-attempt-changed');
    if (!committed) await rename(source, path.join(directory, collectionId));
    return { ...(await snapshot(directory, collectionId)).detail, alreadyRetained: committed, actor, rationale };
  });
}
