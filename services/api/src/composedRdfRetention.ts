import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readdir, rename } from 'node:fs/promises';
import { COMPOSED_RDF_LIMITS, COMPOSED_RDF_RETENTION_LIMITS as limits, composedRdfRevisionInput, isComposedRdfReceipt, isComposedRdfHistory,
  isComposedRdfJobId, normalizeComposedRdfJobs, normalizeComposedRdfPolicy, workbenchDraftJson, isVerifiedActor, principalActor,
  type ComposedRdfReceipt, type ComposedRdfRetainedEntry, type ComposedRdfHistory, type VerifiedActor } from '@sodpub/core';
import { archiveDigest, archiveJobPaths, hashArchiveFile, requireArchiveDirectory } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { ComposedRdfError, withPreparedComposedRdf, type PreparedComposedRdf } from './composedRdf.js';
import { authMode } from './auth.js';

const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const missing = (e: unknown) => (e as NodeJS.ErrnoException)?.code === 'ENOENT';
const encode = (value: unknown) => Buffer.from(workbenchDraftJson(value), 'utf8');
const partial = /^\.partial-([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;

/** Historical reads need the original job root, not mutable output, targets, imports or manifests. */
async function location(dataDir: string, jobId: string) {
  if (!isComposedRdfJobId(jobId)) throw new ComposedRdfError('composed-selection-invalid', 400);
  const job = await archiveJobPaths(dataDir, jobId);
  return { ...job, directory: path.join(job.root, 'rdf-compositions') };
}
async function store(directory: string, create = false) {
  if (create) await mkdir(directory, { recursive: false, mode: 0o700 }).catch(e => { if (e.code !== 'EEXIST') throw e; });
  try { if (path.relative(directory, await requireArchiveDirectory(directory)) !== '') throw new Error('Redirected composition store'); }
  catch (e) { if (!create && missing(e)) return null; throw e; }
  const entries = await readdir(directory, { withFileTypes: true });
  if (entries.length > limits.entries) throw new ComposedRdfError('composed-retention-limit', 413);
  if (entries.some(entry => !hash(entry.name) && !partial.test(entry.name))) throw new ComposedRdfError('composed-retention-store-invalid', 503);
  return entries;
}
async function readBytes(file: string, maximum: number) {
  const link = await lstat(file);
  if (!link.isFile() || link.isSymbolicLink() || link.size > maximum) throw new Error('Invalid composition file');
  const handle = await open(file, 'r');
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.size > maximum || before.ino !== link.ino || before.dev !== link.dev) throw new Error('Changed composition file');
    const buffer = Buffer.alloc(before.size + 1); let offset = 0;
    while (offset < buffer.length) {
      const read = await handle.read(buffer, offset, buffer.length - offset, offset); if (!read.bytesRead) break; offset += read.bytesRead;
    }
    const after = await handle.stat();
    if (offset !== before.size || before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new Error('Changed composition file');
    return buffer.subarray(0, offset);
  } finally { await handle.close(); }
}
function summary(receipt: ComposedRdfReceipt): ComposedRdfRetainedEntry {
  const bytes = encode(receipt), preview = receipt.preview;
  return { revision: receipt.revision, status: 'verified', createdAt: receipt.createdAt, actor: receipt.actor, identity: receipt.verifiedActor ? 'authenticated' : 'asserted',
    jobIds: preview.jobIds, statements: preview.report.statements, subjects: preview.report.subjects, policy: preview.policy,
    nquadsSha256: receipt.files.nquads.sha256, bytes: receipt.files.nquads.bytes, receiptSha256: archiveDigest(bytes), receiptBytes: bytes.length,
    observationSha256: receipt.files.observation.sha256, observationBytes: receipt.files.observation.bytes };
}
async function readSnapshot(directory: string, jobId: string, revision: string, output = false, root = path.join(directory, revision)) {
  if (!hash(revision)) throw new ComposedRdfError('composed-retention-revision-invalid', 400);
  if (path.relative(root, await requireArchiveDirectory(root)) !== '') throw new Error('Redirected composition snapshot');
  const entries = await readdir(root, { withFileTypes: true });
  if (entries.length !== 3 || entries.some(entry => !entry.isFile() || entry.isSymbolicLink() || !['receipt.json', 'observation.json', 'instances.nq'].includes(entry.name))) throw new Error('Incomplete composition snapshot');
  const envelope = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBytes(path.join(root, 'receipt.json'), limits.receiptBytes)));
  if (!envelope || Object.keys(envelope).some(key => !['schemaVersion', 'sha256', 'receipt'].includes(key)) || envelope.schemaVersion !== 'sodpub-composed-rdf-store-1'
    || !isComposedRdfReceipt(envelope.receipt) || envelope.receipt.jobId !== jobId || envelope.receipt.revision !== revision) throw new Error('Invalid composition receipt');
  const receipt = envelope.receipt, receiptBytes = encode(receipt);
  if (receiptBytes.length > limits.receiptBytes || archiveDigest(receiptBytes) !== envelope.sha256
    || archiveDigest(workbenchDraftJson(composedRdfRevisionInput(receipt.preview))) !== revision) throw new Error('Changed composition receipt');
  const observation = await readBytes(path.join(root, 'observation.json'), COMPOSED_RDF_LIMITS.previewBytes);
  if (observation.length !== receipt.files.observation.bytes || archiveDigest(observation) !== receipt.files.observation.sha256
    || !observation.equals(encode(receipt.preview))) throw new Error('Changed composition observation');
  let nquads: Buffer | undefined;
  const file = path.join(root, 'instances.nq');
  const checked = output ? (nquads = await readBytes(file, COMPOSED_RDF_LIMITS.outputBytes), { bytes: nquads.length, sha256: archiveDigest(nquads) })
    : await hashArchiveFile(file, COMPOSED_RDF_LIMITS.outputBytes);
  if (checked.bytes !== receipt.files.nquads.bytes || checked.sha256 !== receipt.files.nquads.sha256) throw new Error('Changed composed RDF');
  return { receipt, receiptBytes, observation, nquads, entry: summary(receipt) };
}
async function existing(directory: string, jobId: string, revision: string) {
  const entries = await store(directory);
  if (!entries?.some(entry => entry.name === revision)) return null;
  return readSnapshot(directory, jobId, revision);
}
async function writeFileOnce(file: string, bytes: Buffer) {
  const handle = await open(file, 'wx', 0o600);
  try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
}
function retentionIntent(jobId: string, input: Record<string, unknown>, verifiedActor?: VerifiedActor) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['jobIds', 'policy', 'revision', 'confirmed', 'actor', 'rationale'].includes(key))
    || input.confirmed !== true || !hash(input.revision) || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.trim().length > 200
    || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.trim().length > 2000) throw new ComposedRdfError('composed-retention-confirmation-required');
  if (authMode() === 'principals' && verifiedActor === undefined
    || verifiedActor !== undefined && (!isVerifiedActor(verifiedActor) || input.actor.trim() !== principalActor(verifiedActor))) throw new ComposedRdfError('composed-identity-context-invalid', 403);
  const revision = input.revision, actor = input.actor.trim(), rationale = input.rationale.trim();
  let ids: string[], policy;
  try { ids = normalizeComposedRdfJobs(jobId, input.jobIds); policy = normalizeComposedRdfPolicy(input.policy); }
  catch { throw new ComposedRdfError('composed-selection-invalid'); }
  return { revision, actor, rationale, ids, policy };
}
export async function retainComposedRdf(dataDir: string, jobId: string, input: Record<string, unknown>, verifiedActor?: VerifiedActor) {
  const intent = retentionIntent(jobId, input, verifiedActor), { revision, ids, policy } = intent;
  const paths = await location(dataDir, jobId);
  const matches = (value: Awaited<ReturnType<typeof readSnapshot>>) => {
    if (JSON.stringify(value.receipt.preview.jobIds) !== JSON.stringify(ids) || workbenchDraftJson(value.receipt.preview.policy) !== workbenchDraftJson(policy)) throw new ComposedRdfError('composed-retention-context-invalid', 409);
    return value;
  };
  // Exact existing snapshots can be reconciled without requiring today's sources to exist or match.
  const old = await withMetadataLock(paths.lockDir, async () => { const value = await existing(paths.directory, jobId, revision); return value ? matches(value) : null; });
  if (old) return { receipt: old.receipt, entry: old.entry, alreadyRetained: true };
  return withPreparedComposedRdf(dataDir, jobId, input, prepared => commitPrepared(paths, jobId, intent, prepared, verifiedActor));
}
/** Internal queue path. Caller holds all selected/direct-target metadata locks; no nested lock acquisition. */
export async function retainPreparedComposedRdfUnlocked(dataDir: string, jobId: string, input: Record<string, unknown>, prepared: PreparedComposedRdf,
  verifiedActor?: VerifiedActor, step?: (event: string) => Promise<void>) {
  return commitPrepared(await location(dataDir, jobId), jobId, retentionIntent(jobId, input, verifiedActor), prepared, verifiedActor, step);
}
async function commitPrepared(paths: Awaited<ReturnType<typeof location>>, jobId: string, intent: ReturnType<typeof retentionIntent>, prepared: PreparedComposedRdf,
  verifiedActor?: VerifiedActor, step?: (event: string) => Promise<void>) {
  const { revision, actor, rationale, ids, policy } = intent;
  await step?.('composition-checking-snapshot');
  if (prepared.preview.revision !== revision) throw new ComposedRdfError('composed-context-changed', 409);
  if (JSON.stringify(prepared.preview.jobIds) !== JSON.stringify(ids) || workbenchDraftJson(prepared.preview.policy) !== workbenchDraftJson(policy)) throw new ComposedRdfError('composed-retention-context-invalid', 409);
  if (!prepared.preview.report.exportable) throw new ComposedRdfError('composed-policy-or-identity-blocked', 409);
  const raced = await existing(paths.directory, jobId, revision);
  if (raced) { await step?.('composition-reusing-snapshot'); return { receipt: raced.receipt, entry: raced.entry, alreadyRetained: true }; }
  const entries = (await store(paths.directory, true))!;
  if (entries.length >= limits.entries) throw new ComposedRdfError('composed-retention-limit', 413);
  const observation = encode(prepared.preview);
  const receipt: ComposedRdfReceipt = { schemaVersion: 'sodpub-composed-rdf-receipt-1', jobId, revision, createdAt: new Date().toISOString(), actor, rationale,
    ...(verifiedActor ? { verifiedActor } : {}), preview: prepared.preview,
    files: { nquads: { sha256: prepared.preview.nquadsSha256, bytes: prepared.output.length }, observation: { sha256: archiveDigest(observation), bytes: observation.length } },
    semantics: { retention: 'application-append-only', sourceStatus: 'historical-not-revalidated', approval: 'not-granted' } };
  const receiptBytes = encode(receipt), envelope = encode({ schemaVersion: 'sodpub-composed-rdf-store-1', sha256: archiveDigest(receiptBytes), receipt });
  if (!isComposedRdfReceipt(receipt) || envelope.length > limits.receiptBytes || observation.length > COMPOSED_RDF_LIMITS.previewBytes) throw new ComposedRdfError('composed-retention-receipt-limit', 413);
  const attempt = path.join(paths.directory, '.partial-' + randomUUID());
  await step?.('composition-writing-snapshot');
  await mkdir(attempt, { mode: 0o700 });
  // Partial attempts remain visible after failure; no automatic deletion, continuation or overwrite.
  await writeFileOnce(path.join(attempt, 'instances.nq'), prepared.output);
  await writeFileOnce(path.join(attempt, 'observation.json'), observation);
  await writeFileOnce(path.join(attempt, 'receipt.json'), envelope);
  await readSnapshot(paths.directory, jobId, revision, false, attempt);
  await step?.('composition-committing-snapshot');
  await rename(attempt, path.join(paths.directory, revision));
  await step?.('composition-verifying-snapshot');
  const checked = await readSnapshot(paths.directory, jobId, revision);
  return { receipt: checked.receipt, entry: checked.entry, alreadyRetained: false };
}
export async function readComposedRdfHistory(dataDir: string, jobId: string): Promise<ComposedRdfHistory> {
  const paths = await location(dataDir, jobId);
  return withMetadataLock(paths.lockDir, async () => {
    const entries = await store(paths.directory), result: ComposedRdfHistory = { schemaVersion: 'sodpub-composed-rdf-history-1', jobId,
      observedAt: new Date().toISOString(), sourceStatus: 'historical-not-revalidated', entries: [], incomplete: [], limit: limits.entries };
    for (const entry of entries ?? []) {
      if (partial.test(entry.name)) { result.incomplete.push(entry.name.slice(9)); continue; }
      try { result.entries.push((await readSnapshot(paths.directory, jobId, entry.name)).entry); }
      catch { result.entries.push({ revision: entry.name, status: 'damaged' }); }
    }
    result.entries.sort((a, b) => a.revision < b.revision ? -1 : a.revision > b.revision ? 1 : 0); result.incomplete.sort();
    if (!isComposedRdfHistory(result) || encode(result).length > limits.historyBytes) throw new ComposedRdfError('composed-retention-history-invalid', 503);
    return result;
  });
}
export async function readRetainedComposedRdf(dataDir: string, jobId: string, revision: string, receiptSha256: unknown, output = false) {
  if (!hash(revision) || !hash(receiptSha256)) throw new ComposedRdfError('composed-retention-revision-invalid', 400);
  const paths = await location(dataDir, jobId);
  return withMetadataLock(paths.lockDir, async () => {
    if (!(await store(paths.directory))?.some(entry => entry.name === revision)) throw new ComposedRdfError('composed-retention-not-found', 404);
    const value = await readSnapshot(paths.directory, jobId, revision, output);
    if (value.entry.receiptSha256 !== receiptSha256) throw new ComposedRdfError('composed-retention-receipt-changed', 409);
    return value;
  });
}
