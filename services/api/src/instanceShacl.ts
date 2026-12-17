import path from 'node:path';
import { lstat, mkdir, readdir } from 'node:fs/promises';
import { inspectInstanceShaclProfile, runInstanceShacl, INSTANCE_SHACL_VERSION, INSTANCE_SHACL_LIMITS as limits } from '@sodpub/core';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import { writeDurableJson } from './durableJson.js';
import { readInstanceRdfHistoryUnlocked, readRetainedInstanceRdfUnlocked } from './instanceRdf.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { shaclDirectory, readShaclProfile, profileInventory, readShaclAssessment, writeShaclBytes, finishShaclAttempt, shaclHash as hash, shaclSha, shaclUuid,
  type ShaclRequest, type ShaclReceipt } from './instanceShaclStore.js';

const reviewer = (input: Record<string, unknown>) => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200) throw new Error('Explicit SHACL confirmation and actor required');
  return input.actor.trim();
};
const descriptor = (value: Awaited<ReturnType<typeof readShaclAssessment>>) => ({ schemaVersion: INSTANCE_SHACL_VERSION, attemptId: value.receipt.request.attemptId,
  status: value.receipt.status, receiptSha256: value.receiptSha256, request: value.receipt.request,
  finishedAt: value.receipt.finishedAt ?? null, error: value.receipt.error ?? null, summary: value.summary, comparison: value.receipt.comparison ?? null,
  files: [{ file: 'state.json', bytes: value.receiptBytes.length, sha256: value.receiptSha256 }, ...(value.receipt.artifacts ?? [])] });
export class InstanceShaclProfileInputError extends Error {}
export function previewInstanceShaclProfile(input: Record<string, unknown>) {
  try {
    if (typeof input.turtle !== 'string' || typeof input.baseIRI !== 'string') throw new Error('Local SHACL Turtle and base required');
    return inspectInstanceShaclProfile(input.turtle, input.baseIRI);
  } catch (error) {
    // Only local user-input inspection errors receive a detailed response, never storage or runtime exceptions.
    throw new InstanceShaclProfileInputError(error instanceof Error ? error.message.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 300) : 'Invalid local SHACL profile');
  }
}
export const importInstanceShaclProfile = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  const actor = reviewer(input), inspection = previewInstanceShaclProfile(input);
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 200 || input.profileId !== inspection.profileId) throw new Error('Profile name and exact preview required');
  const directory = (await shaclDirectory(jobDir, 'profiles', true))!, file = path.join(directory, inspection.profileId + '.json');
  const existing = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (existing) { await readShaclProfile(jobDir, inspection.profileId); return { inspection, alreadyImported: true }; }
  if ((await readdir(directory)).length >= limits.profiles) throw new Error('At most 20 retained SHACL profiles');
  const record = { schemaVersion: INSTANCE_SHACL_VERSION, inspection, turtle: input.turtle, baseIRI: inspection.baseIRI, name: input.name.trim(), actor, timestamp: new Date().toISOString() };
  if (Buffer.byteLength(JSON.stringify(record, null, 2)) > 512 * 1024) throw new Error('SHACL retained profile exceeds 512 KiB');
  await markPackageStale(jobDir, 'Local instance SHACL profile retained; refresh evidence ZIP');
  await writeDurableJson(file, record);
  return { inspection, alreadyImported: false };
});
export const readInstanceShaclState = (jobDir: string) => withMetadataLock(jobDir, async () => {
  const profiles = await profileInventory(jobDir), history = await readInstanceRdfHistoryUnlocked(jobDir, false), exports = [];
  for (const entry of history.entries) if (entry.status !== 'damaged') {
    const source = await readRetainedInstanceRdfUnlocked(jobDir, entry.revision);
    exports.push({ revision: entry.revision, evidenceSha256: source.evidenceSha256, turtleSha256: source.evidence.preview.turtleSha256,
      bytes: source.turtle.length, triples: source.evidence.preview.triples, timestamp: source.evidence.timestamp });
  }
  const directory = await shaclDirectory(jobDir, 'assessments'), assessments = [];
  if (directory) {
    const entries = await readdir(directory); if (entries.length > limits.attempts) throw new Error('SHACL attempt inventory exceeds 20 entries');
    for (const attemptId of entries.sort()) {
      if (!shaclUuid(attemptId)) throw new Error('Unrecognized SHACL assessment entry');
      try { const d = descriptor(await readShaclAssessment(jobDir, attemptId)); assessments.push({ ...d, summary: d.summary ? { outcome: d.summary.outcome, resultCount: d.summary.resultCount, complete: d.summary.complete } : null }); }
      catch { assessments.push({ attemptId, status: 'damaged' as const }); }
    }
  }
  return { schemaVersion: INSTANCE_SHACL_VERSION, profiles, exports, assessments, scope: 'retained-export-snapshots-not-current-model-or-portal-approval' as const };
});
type Sources = { data: Buffer; shapes: Buffer; profileRecord: Buffer; exportEvidence: Buffer; source: ShaclRequest['source']; assertUnchanged: () => Promise<void>;
  replay?: { original: Awaited<ReturnType<typeof readShaclAssessment>>; attemptId: string; receiptSha256: string } };
async function assess(jobDir: string, input: Record<string, unknown>, sources: Sources) {
  const actor = reviewer(input);
  if (!shaclUuid(input.attemptId) || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000) throw new Error('Fixed attempt ID and rationale required');
  const replay = sources.replay ? { attemptId: sources.replay.attemptId, receiptSha256: sources.replay.receiptSha256 } : undefined;
  const parent = (await shaclDirectory(jobDir, 'assessments', true))!, directory = path.join(parent, input.attemptId);
  const existing = await lstat(directory).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (existing) {
    const value = await readShaclAssessment(jobDir, input.attemptId), old = value.receipt.request;
    if (old.actor !== actor || old.rationale !== input.rationale.trim() || JSON.stringify(old.source) !== JSON.stringify(sources.source) || JSON.stringify(old.replay) !== JSON.stringify(replay)) throw new MetadataRevisionConflict('SHACL attempt ID is bound to different intent');
    return descriptor(value);
  }
  if ((await readdir(parent)).length >= limits.attempts) throw new Error('At most 20 retained SHACL attempts');
  const software = await captureSemanticReplaySoftware(), request: ShaclRequest = { schemaVersion: INSTANCE_SHACL_VERSION,
    attemptId: input.attemptId, actor, rationale: input.rationale.trim(), startedAt: new Date().toISOString(), source: sources.source, ...(replay ? { replay } : {}) };
  const requestText = JSON.stringify(request, null, 2) + '\n', softwareText = JSON.stringify(software, null, 2) + '\n';
  if (Buffer.byteLength(requestText) > 16 * 1024 || Buffer.byteLength(softwareText) > 2 * 1024 * 1024) throw new Error('SHACL complete request/software exceeds its retained byte limit');
  const receipt: ShaclReceipt = { schemaVersion: INSTANCE_SHACL_VERSION, status: 'started', request, requestSha256: hash(requestText) };
  await markPackageStale(jobDir, 'Instance SHACL assessment requested; refresh ZIP after observing the retained outcome');
  await mkdir(directory, { mode: 0o700 });
  await writeDurableJson(path.join(directory, 'state.json'), receipt);
  await writeShaclBytes(directory, 'request.json', requestText);
  await writeShaclBytes(directory, 'data.ttl', sources.data);
  await writeShaclBytes(directory, 'shapes.ttl', sources.shapes);
  await writeShaclBytes(directory, 'profile-record.json', sources.profileRecord);
  await writeShaclBytes(directory, 'export-evidence.json', sources.exportEvidence);
  await writeShaclBytes(directory, 'software.json', softwareText);
  let finalReceipt: ShaclReceipt;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const result = await runInstanceShacl(decoder.decode(sources.data), decoder.decode(sources.shapes), sources.source.baseIRI);
    await sources.assertUnchanged();
    if ((await captureSemanticReplaySoftware()).identitySha256 !== software.identitySha256) throw new Error('instance-shacl-software-changed');
    await writeShaclBytes(directory, 'summary.json', JSON.stringify(result.summary, null, 2) + '\n');
    await writeShaclBytes(directory, 'report.ttl', result.reportTurtle);
    await writeShaclBytes(directory, 'effective-shapes.ttl', result.effectiveShapesTurtle);
    const original = sources.replay?.original;
    const comparison = original?.summary ? { attemptId: original.receipt.request.attemptId, receiptSha256: original.receiptSha256,
      summaryEqual: JSON.stringify(original.summary) === JSON.stringify(result.summary), reportBytesEqual: original.content.get('report.ttl')!.equals(Buffer.from(result.reportTurtle)),
      softwareEqual: JSON.parse(original.content.get('software.json')!.toString('utf8')).identitySha256 === software.identitySha256 } : undefined;
    finalReceipt = { ...receipt, status: 'completed', ...(comparison ? { comparison } : {}) };
  } catch (error) {
    finalReceipt = { ...receipt, status: 'failed', error: error instanceof Error ? error.message.slice(0, 200) : 'instance-shacl-failed' };
  }
  await finishShaclAttempt(directory, finalReceipt);
  return descriptor(await readShaclAssessment(jobDir, request.attemptId));
}
export const runInstanceShaclAssessment = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  reviewer(input);
  if (!shaclSha(input.profileId) || !shaclSha(input.profileRecordSha256) || !shaclSha(input.revision) || !shaclSha(input.turtleSha256) || !shaclSha(input.evidenceSha256)) throw new Error('Exact profile and retained graph pins required');
  const profile = await readShaclProfile(jobDir, input.profileId), source = await readRetainedInstanceRdfUnlocked(jobDir, input.revision);
  if (profile.sha256 !== input.profileRecordSha256 || source.evidenceSha256 !== input.evidenceSha256 || hash(source.turtle) !== input.turtleSha256) throw new MetadataRevisionConflict('SHACL source selection changed');
  const sourceBinding = { revision: input.revision, evidenceSha256: source.evidenceSha256, turtleSha256: hash(source.turtle), profileId: input.profileId,
    profileRecordSha256: profile.sha256, shapesSha256: profile.inspection.sourceSha256, baseIRI: profile.inspection.baseIRI };
  return assess(jobDir, input, { data: source.turtle, shapes: Buffer.from(profile.record.turtle), profileRecord: profile.bytes, exportEvidence: source.evidenceBytes, source: sourceBinding,
    assertUnchanged: async () => {
      const p = await readShaclProfile(jobDir, sourceBinding.profileId), r = await readRetainedInstanceRdfUnlocked(jobDir, sourceBinding.revision);
      if (p.sha256 !== sourceBinding.profileRecordSha256 || r.evidenceSha256 !== sourceBinding.evidenceSha256 || hash(r.turtle) !== sourceBinding.turtleSha256) throw new MetadataRevisionConflict('SHACL inputs changed during computation');
    } });
});
export const replayInstanceShaclAssessment = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  reviewer(input);
  if (!shaclUuid(input.sourceAttemptId) || !shaclSha(input.sourceReceiptSha256)) throw new Error('Exact original assessment pin required');
  const original = await readShaclAssessment(jobDir, input.sourceAttemptId);
  if (original.receipt.status !== 'completed' || original.receiptSha256 !== input.sourceReceiptSha256) throw new MetadataRevisionConflict('Original assessment is incomplete or changed');
  return assess(jobDir, input, { data: original.content.get('data.ttl')!, shapes: original.content.get('shapes.ttl')!, profileRecord: original.content.get('profile-record.json')!,
    exportEvidence: original.content.get('export-evidence.json')!, source: original.receipt.request.source,
    replay: { original, attemptId: input.sourceAttemptId, receiptSha256: input.sourceReceiptSha256 },
    assertUnchanged: async () => { if ((await readShaclAssessment(jobDir, original.receipt.request.attemptId)).receiptSha256 !== original.receiptSha256) throw new MetadataRevisionConflict('Original replay inputs changed'); } });
});
export const inspectInstanceShaclAssessment = (jobDir: string, attemptId: string) => withMetadataLock(jobDir, async () => descriptor(await readShaclAssessment(jobDir, attemptId)));
export const downloadInstanceShaclArtifact = (jobDir: string, attemptId: string, file: string, expectedReceiptSha256: unknown) => withMetadataLock(jobDir, async () => {
  const value = await readShaclAssessment(jobDir, attemptId);
  if (!shaclSha(expectedReceiptSha256) || value.receiptSha256 !== expectedReceiptSha256) throw new MetadataRevisionConflict('SHACL receipt changed before download');
  if (file === 'state.json') return value.receiptBytes;
  const bytes = value.content.get(file as keyof typeof import('./instanceShaclStore.js').SHACL_ARTIFACTS); if (!bytes) throw new Error('SHACL artifact unavailable');
  return bytes;
});
