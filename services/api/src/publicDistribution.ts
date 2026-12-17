import { open, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PUBLIC_DISTRIBUTION_LIMITS as limits, PUBLIC_DISTRIBUTION_VERSION, distributionHttpUrl, distributionPublicUrl,
  isPublicDistributionPreview, publicDistributionContent, type PublicDistributionPreview, type PublicDistributionProof, type VerifiedActor } from '@sodpub/core';
import { archiveDigest, validArchiveId, requireArchiveDirectory } from './archivalFiles.js';
import { readPublicationMetadataState } from './officialMetadataValidation.js';
import { readFinalPublicationDecision, PublicationNotReadyError } from './signoff.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import { writeDurableJson } from './durableJson.js';
import { observePublicArtifact } from './publicArtifactObservation.js';
import { readPublicationPayloadFile as readSelectedFile, type PublicationPayloadReader } from './publicationPayloadFiles.js';

import { publicDistributionConfiguration as configuration, publicDistributionTarget as targetFor } from './publicDistributionStorage.js';
import { readManagedRdfDistributionEvidenceUnlocked } from './publicRdfDistribution.js';

async function prepare(jobDir: string, jobId: string, reader?: PublicationPayloadReader) {
  if (!validArchiveId(jobId)) throw new Error('distribution-job-invalid');
  const settings = configuration();
  const read = (relative: string, max: number) => reader ? reader(relative) : readSelectedFile(jobDir, relative, max);
  const [csv, csvw, draftBytes, signoffs, state, decision] = await Promise.all([
    read('improved/dataset_improved.csv', limits.csvBytes), read('metadata/csvw-metadata.json', 16 * 1024 * 1024),
    read('metadata-stewardship/publication-metadata-draft.json', 256 * 1024), read('approval/signoff-ledger.json', 1024 * 1024),
    readPublicationMetadataState(jobDir), readFinalPublicationDecision(jobDir)
  ]);
  const sha256 = archiveDigest(csv), target = targetFor(settings, jobId, sha256);
  const reasons = [...decision.blockingReasons];
  if (!target) reasons.push('distribution-target-configuration-required');
  if (!settings.accessKeyId || !settings.secretAccessKey) reasons.push('distribution-storage-credentials-required');
  const metadataUrl = typeof state.draft.distributionUrl === 'string' ? state.draft.distributionUrl : null;
  if (target && metadataUrl !== target.publicUrl) reasons.push('distribution-metadata-url-mismatch');
  const preview: PublicDistributionPreview = { schemaVersion: PUBLIC_DISTRIBUTION_VERSION, jobId, observedAt: new Date().toISOString(), revision: '',
    source: { path: 'improved/dataset_improved.csv', bytes: csv.length, sha256, csvwSha256: archiveDigest(csvw) },
    draftRevision: state.draftRevision, draftSha256: archiveDigest(draftBytes), signoffsSha256: archiveDigest(signoffs), metadataUrl, target,
    readyForPublication: reasons.length === 0, blockingReasons: [...new Set(reasons)],
    scope: { fileCount: 1, approvalRequired: true, privateEvidenceIncluded: false, publicAccess: 'operator-configured-not-checked',
      overwrite: 'conditional-create-only', publicRead: 'one-explicit-post-put-byte-check', portalMetadataTransferred: false, publicBytesVerified: false } };
  preview.revision = archiveDigest(publicDistributionContent(preview));
  if (!isPublicDistributionPreview(preview) || Buffer.byteLength(JSON.stringify(preview)) > limits.responseBytes) throw new Error('distribution-preview-invalid');
  return { preview, csv, settings };
}
/** Caller owns the metadata lock. No remote access and no writes. */
export const readPublicDistributionPreviewUnlocked = async (jobDir: string, jobId: string, reader?: PublicationPayloadReader) => (await prepare(jobDir, jobId, reader)).preview;
const activeReads = new Set<string>();
export class PublicDistributionBusy extends Error {}
export async function readPublicDistributionPreview(jobDir: string, jobId: string) {
  if (activeReads.has(jobDir) || activeReads.size >= 2) throw new PublicDistributionBusy('distribution-preview-busy');
  activeReads.add(jobDir);
  try { return await withMetadataLock(jobDir, () => readPublicDistributionPreviewUnlocked(jobDir, jobId)); }
  finally { activeReads.delete(jobDir); }
}

/** Local historical public-byte verification only. piveau calls this under the source lock; no remote read. */
export async function readManagedDistributionEvidenceUnlocked(jobDir: string, jobId: string, distributionUrl: string | null, reader?: PublicationPayloadReader,
  onVerified?: (proof: PublicDistributionProof) => void): Promise<'external' | 'public-verified-retained' | 'public-rdf-verified-retained' | 'missing' | 'unavailable' | 'stale-url'> {
  const settings = configuration();
  if (!distributionHttpUrl(settings.publicBaseUrl) || !distributionUrl) return 'external';
  if (!/^(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?$/.test(settings.prefix)) return 'unavailable';
  try {
    const actual = new URL(distributionUrl), managedRoot = new URL(distributionPublicUrl(settings.publicBaseUrl, settings.prefix ? settings.prefix + '/' : ''));
    // Classify URL origin/decoded path, so spelling/percent encoding cannot disguise another managed job as external.
    const actualPath = decodeURIComponent(actual.pathname), rootPath = decodeURIComponent(managedRoot.pathname);
    if (actual.origin !== managedRoot.origin || !actualPath.startsWith(rootPath)) return 'external';
    const jobRoot = new URL(distributionPublicUrl(settings.publicBaseUrl, `${settings.prefix ? settings.prefix + '/' : ''}${jobId}/`));
    if (!actualPath.startsWith(decodeURIComponent(jobRoot.pathname))) return 'stale-url';
    if (actualPath.endsWith('/instances.ttl')) return readManagedRdfDistributionEvidenceUnlocked(jobDir, jobId, distributionUrl, onVerified);
    const csv = await (reader ? reader('improved/dataset_improved.csv') : readSelectedFile(jobDir, 'improved/dataset_improved.csv', limits.csvBytes)), sha256 = archiveDigest(csv), target = targetFor(settings, jobId, sha256);
    if (!target) return 'unavailable';
    if (distributionUrl !== target.publicUrl) return 'stale-url';
    const root = path.join(await requireArchiveDirectory(jobDir), 'connectors', 'distribution-publications');
    try { await requireArchiveDirectory(root); } catch (failure) { if ((failure as NodeJS.ErrnoException).code === 'ENOENT') return 'missing'; throw failure; }
    const entries = await readdir(root, { withFileTypes: true });
    if (entries.length > 100) return 'unavailable';
    let unavailable = false;
    for (const entry of entries) {
      if (!entry.isDirectory() || !validArchiveId(entry.name)) { unavailable = true; continue; }
      try {
        const relative = `connectors/distribution-publications/${entry.name}/`;
        const requestBytes = await readSelectedFile(jobDir, relative + 'request.json', 64 * 1024);
        const request = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(requestBytes));
        const { actor: _actor, rationale: _rationale, verifiedActor: _identity, ...snapshot } = request;
        const resultBytes = await readSelectedFile(jobDir, relative + 'result.json', 8192);
        const result = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(resultBytes));
        if (!isPublicDistributionPreview(snapshot) || snapshot.jobId !== jobId || snapshot.revision !== archiveDigest(publicDistributionContent(snapshot))
          || result.schemaVersion !== PUBLIC_DISTRIBUTION_VERSION || result.attemptId !== entry.name || result.revision !== snapshot.revision
          || !['sending', 'accepted', 'rejected', 'uncertain'].includes(result.status)) throw new Error('distribution-evidence-invalid');
        if (result.status !== 'sending' && typeof result.timestamp === 'string' && Number.isFinite(Date.parse(result.timestamp))
          && (result.status !== 'accepted' || Number.isInteger(result.httpStatus) && result.httpStatus >= 200 && result.httpStatus < 300)
          && (result.status !== 'rejected' || Number.isInteger(result.httpStatus) && result.httpStatus >= 400 && result.httpStatus < 500)
          && snapshot.readyForPublication && snapshot.source.sha256 === sha256 && snapshot.source.bytes === csv.length && JSON.stringify(snapshot.target) === JSON.stringify(target)
          && result.publicUrl === target.publicUrl && result.key === target.key && result.bucket === target.bucket && result.csvSha256 === sha256 && result.bytes === csv.length
          && result.publicVerification?.status === 'matched' && result.publicVerification.httpStatus === 200 && result.publicVerification.bytes === csv.length
          && typeof result.publicVerification.observedAt === 'string' && Number.isFinite(Date.parse(result.publicVerification.observedAt))
          && result.publicVerification.sha256 === sha256 && result.publicBytesVerified === true && result.portalMetadataTransferred === false) {
          onVerified?.({ kind: 'csv', filename: 'dataset.csv', bytes: csv.length, sha256, attemptId: entry.name,
            requestSha256: archiveDigest(requestBytes), resultSha256: archiveDigest(resultBytes), publicationRevision: snapshot.revision,
            uploadStatus: result.status, uploadHttpStatus: result.httpStatus, verifiedAt: result.publicVerification.observedAt });
          return 'public-verified-retained';
        }
      } catch { unavailable = true; }
    }
    return unavailable ? 'unavailable' : 'missing';
  } catch { return 'unavailable'; }
}

/** One operator-authorized unauthenticated GET of the configured URL. Never follow redirects or retry. */
async function verifyPublicCsv(publicUrl: string, expected: PublicDistributionPreview['source']) {
  return observePublicArtifact(publicUrl, expected, { timeoutMs: limits.publicReadMs, maxBytes: limits.csvBytes });
}

/** Coordinator-owned source lock: one CSV, one conditional PUT, one separately recorded public GET, no retry. */
export async function uploadPublicDistributionUnlocked(jobDir: string, jobId: string, input: {
  operationId: string; revision: string; actor: string; rationale: string; verifiedActor?: VerifiedActor;
}, step: (name: string) => Promise<void>) {
  if (!validArchiveId(input.operationId)) throw new Error('distribution-attempt-invalid');
  const { preview, csv, settings } = await prepare(jobDir, jobId);
  if (preview.revision !== input.revision) throw new MetadataRevisionConflict('distribution-preview-changed');
  if (!preview.readyForPublication || !preview.target) throw new PublicationNotReadyError('distribution-publication-blocked');
  const root = await requireArchiveDirectory(jobDir), connectors = path.join(root, 'connectors');
  await requireArchiveDirectory(connectors);
  await markPackageStale(jobDir, 'Public CSV distribution attempt recorded');
  const store = path.join(connectors, 'distribution-publications');
  await mkdir(store, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(store);
  const directory = path.join(store, input.operationId); await mkdir(directory, { mode: 0o700 });
  // This private receipt contains bindings and operator intent, never the original/evidence package or S3 credentials.
  const requestFile = await open(path.join(directory, 'request.json'), 'wx', 0o600);
  try { await requestFile.writeFile(JSON.stringify({ ...preview, actor: input.actor, rationale: input.rationale,
    ...(input.verifiedActor ? { verifiedActor: input.verifiedActor } : {}) }, null, 2)); await requestFile.sync(); }
  finally { await requestFile.close(); }
  const record = async <S extends 'sending' | 'accepted' | 'rejected' | 'uncertain'>(status: S, httpStatus: number | null,
    publicVerification?: Awaited<ReturnType<typeof verifyPublicCsv>>) => {
    const result = { schemaVersion: PUBLIC_DISTRIBUTION_VERSION, attemptId: input.operationId, revision: preview.revision, timestamp: new Date().toISOString(), status, httpStatus,
      publicUrl: preview.target!.publicUrl, key: preview.target!.key, bucket: preview.target!.bucket, csvSha256: preview.source.sha256, bytes: csv.length,
      publicBytesVerified: publicVerification?.status === 'matched', portalMetadataTransferred: false, ...(publicVerification ? { publicVerification } : {}) };
    await writeDurableJson(path.join(directory, 'result.json'), result); return result;
  };
  await record('sending', null);
  const client = new S3Client({ endpoint: settings.endpoint, region: settings.region, forcePathStyle: settings.forcePathStyle, maxAttempts: 1,
    credentials: { accessKeyId: settings.accessKeyId, secretAccessKey: settings.secretAccessKey } });
  try {
    await step('remote-effects-starting');
    let status: 'accepted' | 'rejected' | 'uncertain' = 'uncertain', httpStatus: number | null = null;
    try {
      const response = await client.send(new PutObjectCommand({ Bucket: preview.target.bucket, Key: preview.target.key, Body: csv, ContentLength: csv.length,
        ContentType: 'text/csv', ContentDisposition: 'attachment; filename="dataset.csv"', IfNoneMatch: '*',
        ChecksumSHA256: Buffer.from(preview.source.sha256, 'hex').toString('base64') }), { abortSignal: AbortSignal.timeout(limits.uploadMs) });
      httpStatus = response.$metadata.httpStatusCode ?? null;
      status = httpStatus !== null && httpStatus >= 200 && httpStatus < 300 ? 'accepted' : 'uncertain';
    } catch (failure) {
      const code = (failure as { $metadata?: { httpStatusCode?: unknown } })?.$metadata?.httpStatusCode;
      httpStatus = typeof code === 'number' && Number.isInteger(code) && code >= 100 && code <= 599 ? code : null;
      // A known 4xx response refuses this request; a 5xx/disconnect may follow an applied write.
      if (httpStatus !== null && httpStatus >= 400 && httpStatus < 500) status = 'rejected';
    }
    // Retain the original PUT outcome before the separately authorized public read. A 412 never becomes an accepted upload.
    await record(status, httpStatus);
    await step('distribution-verifying-public-bytes');
    return await record(status, httpStatus, await verifyPublicCsv(preview.target.publicUrl, preview.source));
  } finally { client.destroy(); }
}
