import { createReadStream } from 'node:fs';
import { readdir, lstat, realpath, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { randomUUID, createHash } from 'node:crypto';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';

export type ObjectStorageExportResult = {
  configured: boolean; bucket?: string; prefix?: string; attemptId?: string;
  status?: 'sending' | 'completed' | 'uncertain';
  uploadedObjects: number; totalObjects?: number; pendingPath?: string | null;
};
export const isObjectStorageConfigured = () =>
  [process.env.S3_ENDPOINT, process.env.S3_ACCESS_KEY_ID, process.env.S3_SECRET_ACCESS_KEY, process.env.S3_BUCKET].every(value => Boolean(value?.trim()));

const listFiles = async (directory: string, base = directory): Promise<string[]> => {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    const info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error('Linked export artifacts are not supported');
    if (info.isDirectory()) files.push(...await listFiles(absolute, base));
    else if (info.isFile()) {
      const relative = path.relative(base, absolute).replace(/\\/g, '/');
      // Local coordination state changes when recording the export, and is not evidence content.
      if (relative !== 'package-refresh/package-refresh-status.json') files.push(relative);
    }
    else throw new Error('Unsupported export artifact');
  }
  return files.sort();
};

const prepareExport = async (jobId: string, directory: string) => {
  if (!isObjectStorageConfigured()) throw new Error('Storage not configured');
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) throw new Error('Invalid job ID');
  const endpoint = new URL(process.env.S3_ENDPOINT!);
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw new Error('Invalid storage endpoint');
  const rootPrefix = (process.env.S3_PREFIX ?? 'sodpub').replace(/^\/+|\/+$/g, '');
  if (rootPrefix.includes('\\') || rootPrefix.split('/').some(part => part === '.' || part === '..') || /[\x00-\x1f]/.test(rootPrefix)) throw new Error('Invalid storage prefix');
  if ((await lstat(directory)).isSymbolicLink()) throw new Error('Linked job directory is not supported');
  const root = await realpath(directory);
  const files = await listFiles(root);
  return { root, files, endpoint, rootPrefix, bucket: process.env.S3_BUCKET!,
    region: process.env.S3_REGION ?? 'us-east-1', forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false' };
};
const fingerprint = async (prepared: Awaited<ReturnType<typeof prepareExport>>, jobId: string) => {
  const inventory = [];
  for (const relative of prepared.files) {
    const hash = createHash('sha256'), stream = createReadStream(path.join(prepared.root, relative));
    let bytes = 0;
    try { for await (const chunk of stream) { hash.update(chunk); bytes += chunk.length; } }
    finally { stream.destroy(); }
    inventory.push({ path: relative, bytes, sha256: hash.digest('hex') });
  }
  const target = { endpoint: prepared.endpoint.href, bucket: prepared.bucket, region: prepared.region,
    forcePathStyle: prepared.forcePathStyle, prefix: `${prepared.rootPrefix ? prepared.rootPrefix + '/' : ''}${jobId}/` };
  return { schemaVersion: 'sodpub-storage-preview-1' as const, ...target, totalObjects: inventory.length,
    totalBytes: inventory.reduce((sum, file) => sum + file.bytes, 0),
    revision: createHash('sha256').update(JSON.stringify({ target, inventory })).digest('hex') };
};
export const readObjectStoragePreview = (jobId: string, directory: string) => withMetadataLock(directory,
  async () => fingerprint(await prepareExport(jobId, directory), jobId));

/** Each explicit attempt has an independent namespace; no rollback or automatic retry. */
export const exportDirectoryToObjectStorage = (jobId: string, directory: string, review?: { revision?: unknown; actor?: unknown; confirmed?: unknown }): Promise<ObjectStorageExportResult> => withMetadataLock(directory, async () => {
  if (!isObjectStorageConfigured()) return { configured: false, uploadedObjects: 0 };
  if (review && (review.confirmed !== true || typeof review.actor !== 'string' || !review.actor.trim() || review.actor.length > 200)) throw new Error('Export confirmation required');
  const prepared = await prepareExport(jobId, directory);
  const { root, files, endpoint, rootPrefix } = prepared;
  const preview = review ? await fingerprint(prepared, jobId) : null;
  if (preview && review?.revision !== preview.revision) throw new MetadataRevisionConflict('Export preview changed');
  const attemptId = randomUUID(), bucket = process.env.S3_BUCKET!;
  const prefix = `${rootPrefix ? rootPrefix + '/' : ''}${jobId}/${attemptId}/`;
  const evidenceDir = path.join(root, 'connectors', 'object-storage-publications', attemptId);
  await markPackageStale(root, 'Object storage export attempt recorded');
  await mkdir(evidenceDir, { recursive: true });
  const confirmed: string[] = [];
  const record = async (status: 'sending' | 'completed' | 'uncertain', pendingPath: string | null): Promise<ObjectStorageExportResult> => {
    const summary = { configured: true, bucket, prefix, attemptId, status, uploadedObjects: confirmed.length, totalObjects: files.length, pendingPath };
    const temporary = path.join(evidenceDir, randomUUID() + '.tmp');
    try {
      await writeFile(temporary, JSON.stringify({ ...summary, actor: typeof review?.actor === 'string' ? review.actor.trim() : null,
        revision: preview?.revision ?? null, timestamp: new Date().toISOString(), confirmedPaths: confirmed }, null, 2), { flag: 'wx' });
      await rename(temporary, path.join(evidenceDir, 'result.json'));
    } finally { await rm(temporary, { force: true }); }
    return summary;
  };
  await record('sending', null);
  const client = new S3Client({ endpoint: endpoint.href, region: process.env.S3_REGION ?? 'us-east-1',
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false', maxAttempts: 1,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! } });
  try {
    for (const relative of files) {
      await record('sending', relative);
      const absolute = path.join(root, relative);
      const resolved = await realpath(absolute), info = await lstat(absolute);
      if (resolved !== absolute || info.isSymbolicLink() || !info.isFile()) throw new Error('Export artifact changed');
      const body = createReadStream(absolute);
      try {
        await client.send(new PutObjectCommand({ Bucket: bucket, Key: prefix + relative, Body: body, ContentLength: info.size }),
          { abortSignal: AbortSignal.timeout(60_000) });
      } catch { return await record('uncertain', relative); }
      finally { body.destroy(); }
      confirmed.push(relative);
      await record('sending', null);
    }
    return await record('completed', null);
  } finally { client.destroy(); }
});
