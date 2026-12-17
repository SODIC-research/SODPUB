import path from 'node:path';
import { createHash } from 'node:crypto';
import { lstat, realpath, mkdir, readdir, open } from 'node:fs/promises';
import { readCheckpointBytes, inspectInstanceShaclProfile, isInstanceShaclResult, isSemanticSoftware, semanticSoftwareContent, INSTANCE_SHACL_LIMITS as limits, INSTANCE_SHACL_VERSION, type InstanceShaclResult } from '@sodpub/core';
import { writeDurableJson } from './durableJson.js';

export const shaclHash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
export const shaclUuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
export const shaclSha = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export const SHACL_ARTIFACTS = { 'data.ttl': limits.dataBytes, 'shapes.ttl': limits.shapesBytes, 'effective-shapes.ttl': limits.jsonBytes, 'report.ttl': limits.reportBytes,
  'summary.json': limits.jsonBytes, 'request.json': 16 * 1024, 'profile-record.json': 512 * 1024, 'export-evidence.json': 2 * 1024 * 1024, 'software.json': 2 * 1024 * 1024 } as const;
export type ShaclArtifact = keyof typeof SHACL_ARTIFACTS;
export type ShaclReadOptions = { signal?: AbortSignal; budget?: { remaining: number } };
export class ShaclObservationReadLimit extends Error {}
export type ShaclRequest = {
  schemaVersion: typeof INSTANCE_SHACL_VERSION; attemptId: string; actor: string; rationale: string; startedAt: string;
  source: { revision: string; evidenceSha256: string; turtleSha256: string; profileId: string; profileRecordSha256: string; shapesSha256: string; baseIRI: string };
  replay?: { attemptId: string; receiptSha256: string };
};
export type ShaclReceipt = { schemaVersion: typeof INSTANCE_SHACL_VERSION; status: 'started' | 'completed' | 'failed'; request: ShaclRequest; requestSha256: string;
  finishedAt?: string; error?: string; artifacts?: Array<{ file: ShaclArtifact; bytes: number; sha256: string }>;
  comparison?: { attemptId: string; receiptSha256: string; summaryEqual: boolean; reportBytesEqual: boolean; softwareEqual: boolean } };

export async function shaclDirectory(jobDir: string, kind: 'profiles' | 'assessments', create = false) {
  const job = await realpath(jobDir), metadata = path.join(job, 'metadata');
  for (const directory of [metadata, path.join(metadata, 'instance-shacl'), path.join(metadata, 'instance-shacl', kind)]) {
    let info = await lstat(directory).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (!info && create) { await mkdir(directory, { mode: 0o700 }); info = await lstat(directory); }
    if (!info) return null;
    const relative = path.relative(job, await realpath(directory));
    if (!info.isDirectory() || info.isSymbolicLink() || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Unsafe SHACL evidence directory');
  }
  return path.join(metadata, 'instance-shacl', kind);
}
export async function shaclBytes(directory: string, name: string, maximum: number, options: ShaclReadOptions = {}) {
  options.signal?.throwIfAborted();
  if (!/^[a-z0-9-]+\.(?:json|ttl)$/.test(name)) throw new Error('Invalid SHACL evidence filename');
  const file = path.join(directory, name), info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink() || info.size > maximum) throw new Error('Unsafe or oversized SHACL evidence');
  if (options.budget) {
    // Reserve the entire held-file read, including the helper's size+1 growth probe, even if a later parse/check fails.
    if (info.size + 1 > options.budget.remaining) throw new ShaclObservationReadLimit('SHACL observation read budget exceeded');
    options.budget.remaining -= info.size + 1;
  }
  const bytes = await readCheckpointBytes(file, options.budget ? info.size : maximum);
  options.signal?.throwIfAborted(); return bytes;
}
export async function writeShaclBytes(directory: string, file: ShaclArtifact, bytes: string | Buffer) {
  const length = Buffer.byteLength(bytes); if (length > SHACL_ARTIFACTS[file]) throw new Error('SHACL artifact exceeds its complete byte limit');
  const handle = await open(path.join(directory, file), 'wx', 0o600);
  try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
}
function checkProfileMetadata(record: any) {
  if (!record || record.schemaVersion !== INSTANCE_SHACL_VERSION || typeof record.name !== 'string' || !record.name.trim() || record.name.length > 200
    || typeof record.actor !== 'string' || !record.actor.trim() || record.actor.length > 200 || typeof record.timestamp !== 'string'
    || !Number.isFinite(Date.parse(record.timestamp))) throw new Error('Invalid retained SHACL profile metadata');
}
export async function readShaclProfile(jobDir: string, profileId: string, options: ShaclReadOptions = {}) {
  if (!shaclSha(profileId)) throw new Error('Invalid SHACL profile ID');
  const directory = await shaclDirectory(jobDir, 'profiles'); if (!directory) throw new Error('SHACL profile unavailable');
  const bytes = await shaclBytes(directory, profileId + '.json', 512 * 1024, options), record = JSON.parse(bytes.toString('utf8'));
  checkProfileMetadata(record);
  const inspection = inspectInstanceShaclProfile(record.turtle, record.baseIRI);
  if (inspection.profileId !== profileId || record.inspection?.profileId !== profileId || JSON.stringify(record.inspection) !== JSON.stringify(inspection)) throw new Error('Damaged SHACL profile');
  return { bytes, record, inspection, sha256: shaclHash(bytes) };
}
export async function profileInventory(jobDir: string, options: ShaclReadOptions = {}) {
  const directory = await shaclDirectory(jobDir, 'profiles'); if (!directory) return [];
  const entries = await readdir(directory); if (entries.length > limits.profiles) throw new Error('SHACL profile inventory exceeds 20 entries');
  const result = [];
  for (const name of entries.sort()) {
    options.signal?.throwIfAborted();
    if (!/^[a-f0-9]{64}\.json$/.test(name)) throw new Error('Unrecognized retained SHACL profile file');
    const profileId = name.slice(0, -5);
    try { const p = await readShaclProfile(jobDir, profileId, options); result.push({ profileId, status: 'available' as const, recordSha256: p.sha256, name: String(p.record.name).slice(0, 200), inspection: p.inspection }); }
    catch (error) { options.signal?.throwIfAborted(); if (error instanceof ShaclObservationReadLimit) throw error; result.push({ profileId, status: 'damaged' as const }); }
  }
  return result;
}
export async function assessmentDirectory(jobDir: string, attemptId: string) {
  if (!shaclUuid(attemptId)) throw new Error('Invalid SHACL attempt ID');
  const parent = await shaclDirectory(jobDir, 'assessments'); if (!parent) throw new Error('SHACL assessment unavailable');
  const directory = path.join(parent, attemptId), info = await lstat(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe SHACL attempt directory');
  return directory;
}
export async function readShaclAssessment(jobDir: string, attemptId: string, options: ShaclReadOptions = {}) {
  const directory = await assessmentDirectory(jobDir, attemptId), receiptBytes = await shaclBytes(directory, 'state.json', 32 * 1024, options);
  const receipt = JSON.parse(receiptBytes.toString('utf8')) as ShaclReceipt;
  if (receipt.schemaVersion !== INSTANCE_SHACL_VERSION || receipt.request?.attemptId !== attemptId || !['started', 'completed', 'failed'].includes(receipt.status)
    || !shaclSha(receipt.requestSha256) || receipt.request.schemaVersion !== INSTANCE_SHACL_VERSION) throw new Error('Invalid SHACL receipt');
  const request = receipt.request, source = request.source;
  if (!source || ![source.revision, source.evidenceSha256, source.turtleSha256, source.profileId, source.profileRecordSha256, source.shapesSha256].every(shaclSha)
    || typeof source.baseIRI !== 'string' || source.baseIRI.length > 2000 || typeof request.actor !== 'string' || !request.actor.trim() || request.actor.length > 200
    || typeof request.rationale !== 'string' || !request.rationale.trim() || request.rationale.length > 2000 || !Number.isFinite(Date.parse(request.startedAt))
    || request.replay && (!shaclUuid(request.replay.attemptId) || !shaclSha(request.replay.receiptSha256))) throw new Error('Invalid SHACL original request');
  if (shaclHash(JSON.stringify(request, null, 2) + '\n') !== receipt.requestSha256
    || receipt.status === 'failed' && (typeof receipt.error !== 'string' || !receipt.error || receipt.error.length > 200)
    || receipt.status === 'completed' && receipt.error !== undefined) throw new Error('Invalid SHACL receipt state');
  const comparison = receipt.comparison;
  if (comparison && (receipt.status !== 'completed' || !request.replay || comparison.attemptId !== request.replay.attemptId
    || comparison.receiptSha256 !== request.replay.receiptSha256 || ![comparison.summaryEqual, comparison.reportBytesEqual, comparison.softwareEqual].every(v => typeof v === 'boolean'))
    || receipt.status === 'completed' && request.replay && !comparison) throw new Error('Invalid SHACL replay comparison');
  const content = new Map<ShaclArtifact, Buffer>(); let summary: InstanceShaclResult | null = null;
  if (receipt.status !== 'started') {
    if (!Array.isArray(receipt.artifacts) || receipt.artifacts.length > Object.keys(SHACL_ARTIFACTS).length || new Set(receipt.artifacts.map(a => a.file)).size !== receipt.artifacts.length) throw new Error('Invalid SHACL artifact inventory');
    const entries = await readdir(directory);
    if (entries.length !== receipt.artifacts.length + 1 || entries.some(name => name !== 'state.json' && !receipt.artifacts!.some(a => a.file === name))) throw new Error('Unverified extra SHACL attempt files');
    let total = 0;
    for (const artifact of receipt.artifacts) {
      if (!(artifact.file in SHACL_ARTIFACTS) || !shaclSha(artifact.sha256)) throw new Error('Invalid SHACL artifact proof');
      const bytes = await shaclBytes(directory, artifact.file, SHACL_ARTIFACTS[artifact.file], options); total += bytes.length;
      if (total > limits.attemptBytes || artifact.bytes !== bytes.length || artifact.sha256 !== shaclHash(bytes)) throw new Error('SHACL artifact bytes differ from receipt');
      content.set(artifact.file, bytes);
    }
    if (!content.has('request.json') || shaclHash(content.get('request.json')!) !== receipt.requestSha256 || JSON.stringify(JSON.parse(content.get('request.json')!.toString('utf8'))) !== JSON.stringify(receipt.request)) throw new Error('SHACL original request mismatch');
    if (!content.has('data.ttl') || !content.has('shapes.ttl') || shaclHash(content.get('data.ttl')!) !== receipt.request.source.turtleSha256 || shaclHash(content.get('shapes.ttl')!) !== receipt.request.source.shapesSha256) throw new Error('SHACL source bytes mismatch');
    if (!content.has('profile-record.json') || !content.has('export-evidence.json') || !content.has('software.json')
      || shaclHash(content.get('profile-record.json')!) !== source.profileRecordSha256 || shaclHash(content.get('export-evidence.json')!) !== source.evidenceSha256
      || typeof receipt.finishedAt !== 'string' || !Number.isFinite(Date.parse(receipt.finishedAt))) throw new Error('SHACL original evidence binding mismatch');
    const profile = JSON.parse(content.get('profile-record.json')!.toString('utf8')), original = JSON.parse(content.get('export-evidence.json')!.toString('utf8'));
    checkProfileMetadata(profile);
    const inspection = inspectInstanceShaclProfile(profile.turtle, profile.baseIRI), software = JSON.parse(content.get('software.json')!.toString('utf8'));
    if (profile.inspection?.profileId !== source.profileId || profile.baseIRI !== source.baseIRI || typeof profile.turtle !== 'string' || shaclHash(profile.turtle) !== source.shapesSha256
      || inspection.profileId !== source.profileId || JSON.stringify(inspection) !== JSON.stringify(profile.inspection)
      || original.preview?.revision !== source.revision || original.preview?.turtleSha256 !== source.turtleSha256
      || !isSemanticSoftware(software) || shaclHash(semanticSoftwareContent(software)) !== software.identitySha256) throw new Error('SHACL embedded source identity mismatch');
    if (receipt.status === 'completed') {
      if (content.size !== Object.keys(SHACL_ARTIFACTS).length) throw new Error('Incomplete successful SHACL attempt');
      const v: unknown = JSON.parse(content.get('summary.json')!.toString('utf8'));
      if (!isInstanceShaclResult(v) || v.dataSha256 !== receipt.request.source.turtleSha256 || v.shapesSha256 !== receipt.request.source.shapesSha256 || v.effectiveShapesSha256 !== shaclHash(content.get('effective-shapes.ttl')!)) throw new Error('Invalid SHACL result binding');
      summary = v;
    }
  }
  options.signal?.throwIfAborted(); return { directory, receipt, receiptBytes, receiptSha256: shaclHash(receiptBytes), content, summary };
}
export async function finishShaclAttempt(directory: string, receipt: ShaclReceipt) {
  const files = await readdir(directory), artifacts: NonNullable<ShaclReceipt['artifacts']> = [];
  for (const name of files.sort()) {
    if (name === 'state.json') continue;
    if (!(name in SHACL_ARTIFACTS)) throw new Error('Unrecognized SHACL attempt output');
    const file = name as ShaclArtifact, bytes = await shaclBytes(directory, file, SHACL_ARTIFACTS[file]);
    artifacts.push({ file, bytes: bytes.length, sha256: shaclHash(bytes) });
  }
  await writeDurableJson(path.join(directory, 'state.json'), { ...receipt, artifacts, finishedAt: new Date().toISOString() });
}
