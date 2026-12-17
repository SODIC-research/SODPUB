import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, realpath, lstat, mkdir, readdir, rename, rm, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { isVerifiedActor, principalActor, normalizeCombinedGraphPolicy, assessCombinedGraphPolicy, enforceCombinedGraphPolicy, type VerifiedActor, type CombinedGraphPolicy } from '@sodpub/core';
import { computeInstanceRdf as createInstanceRdf, computeSharedInstanceRdf as createSharedInstanceRdf } from './semanticComputation.js';
import { hasSharedIdentity } from './semanticIdentity.js';
import { loadRowSubjectContextUnlocked } from './rowSubjectModels.js';
import { validateImportedPropertyApplication } from './importedPropertyReviews.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { withTargetRelationLocks, validatedTargetRelations } from './targetRowRelations.js';
import { markPackageStale } from './packageRefresh.js';
import { validatedRowRelations } from './rowRelations.js';
import { validatedNestedResources } from './nestedResources.js';
import { validatedNestedRelations } from './nestedRelations.js';
import { SEMANTIC_REPLAY_LIMITS, isSemanticSoftware, isSemanticExportSoftwareReference, semanticSoftwareContent, type SemanticSoftware } from '@sodpub/core';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const MAXIMUM_RDF_EVIDENCE_BYTES = 2 * 1024 * 1024;
async function fileWithin(jobDir: string, relative: string, maximum: number) {
  const root = await realpath(jobDir), file = path.join(root, relative), resolved = await realpath(file);
  const rel = path.relative(root, resolved), info = await lstat(file);
  if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel) || !info.isFile() || info.isSymbolicLink() || info.size > maximum) throw new Error('Invalid RDF evidence file');
  return readFile(file);
}
async function prepare(jobDir: string, graphPolicy?: CombinedGraphPolicy) {
  const context = await loadRowSubjectContextUnlocked(jobDir);
  const nested = await validatedNestedResources(jobDir, context);
  const nestedLinks = await validatedNestedRelations(jobDir, context, nested);
  if (!context.state.current || context.state.stale || (!context.imported.active.length && !context.relations.active.length && !context.targetRelations.active.length && !nested.inputs.length)) throw new MetadataRevisionConflict('Current row model and reviewed assignments required');
  const relations = validatedRowRelations(context);
  const targetRelations = await validatedTargetRelations(jobDir, context);
  let applicationSha256: string | null = null, draftSha256: string | null = null;
  if (context.imported.active.length) {
    const applicationBytes = await fileWithin(jobDir, 'metadata/imported-property-application.json', 4 * 1024 * 1024);
    const application = JSON.parse(applicationBytes.toString('utf8'));
    const draftBytes = await fileWithin(jobDir, 'metadata-stewardship/publication-metadata-draft.json', 4 * 1024 * 1024);
    const draft = JSON.parse(draftBytes.toString('utf8'));
    if (draft.semanticMappingEvidenceKind !== 'imported-properties-1' || draft.semanticMappingRevision !== hash(applicationBytes)
      || application.sourceSha256 !== context.sourceSha256 || application.csvwSha256 !== context.csvwSha256) throw new MetadataRevisionConflict('Imported mapping evidence changed');
    await validateImportedPropertyApplication(jobDir, application, context.source, context.csvwBytes);
    applicationSha256 = hash(applicationBytes); draftSha256 = hash(draftBytes);
  }
  const sharedIdentity = hasSharedIdentity(nested.inputs) || targetRelations.some(entry => entry.target.nestedResource && hasSharedIdentity(entry.target.nestedResource.models));
  const result = await (sharedIdentity ? createSharedInstanceRdf : createInstanceRdf)(context.csv, context.state.current.model.definition, context.imported.active, [...relations, ...targetRelations], undefined, nested.inputs, nestedLinks.definitions);
  const targetEvidence = targetRelations.map(entry => entry.evidence);
  const relationReviewsSha256 = context.relations.bytes ? hash(context.relations.bytes) : null;
  const nestedResourceReviewsSha256 = nested.bytes ? hash(nested.bytes) : null;
  const nestedRelationReviewsSha256 = nestedLinks.bytes ? hash(nestedLinks.bytes) : null;
  const revision = hash(JSON.stringify([result.methodVersion, context.state.revision, applicationSha256, draftSha256, relationReviewsSha256, targetEvidence, nestedResourceReviewsSha256, nestedRelationReviewsSha256, ...(graphPolicy ? [graphPolicy] : [])]));
  const { turtle, ...statistics } = result;
  const graphPolicyAssessment = graphPolicy ? assessCombinedGraphPolicy(result.combinedRelations, graphPolicy) : undefined;
  const preview = { ...(graphPolicy ? { graphPolicy, graphPolicyAssessment, exportable: graphPolicyAssessment!.passed } : {}), schemaVersion: 'sodpub-instance-rdf-preview-1' as const, revision, ...statistics,
    sourceSha256: context.sourceSha256, csvwSha256: context.csvwSha256, applicationSha256, relationReviewsSha256, targetEvidence, nestedResourceReviewsSha256, nestedRelationReviewsSha256,
    ...(nestedLinks.evidence.length ? { nestedRelationEvidence: nestedLinks.evidence.map(review => ({ key: review.definition.key, actor: review.actor, rationale: review.rationale, timestamp: review.timestamp, source: review.source, contextRevision: review.contextRevision, assessmentSha256: hash(JSON.stringify(review.assessment)) })) } : {}),
    ...(nested.evidence.length ? { nestedResourceEvidence: nested.evidence.map(review => ({ key: review.definition.key, actor: review.actor, rationale: review.rationale, timestamp: review.timestamp,
      ...(review.assessment?.ancestorReviews ? { ancestorReviews: review.assessment.ancestorReviews } : {}),
      ...(review.assessment?.identityBinding ? { identityBinding: review.assessment.identityBinding } : {}),
      contextRevision: review.contextRevision, source: review.source, assessmentSha256: hash(JSON.stringify(review.assessment)) })) } : {}),
    ontologyImportId: context.state.current.model.definition.ontologyImportId, classIRI: context.state.current.model.definition.classIRI,
    turtleSha256: hash(turtle), bytes: Buffer.byteLength(turtle), sample: turtle.split('\n').slice(0, 10).join('\n').slice(0, 4000) };
  if (Buffer.byteLength(JSON.stringify(preview)) > 1024 * 1024) throw new Error('RDF preview evidence exceeds 1 MiB');
  return { turtle, preview, binding: { sourceSha256: context.sourceSha256, csvwSha256: context.csvwSha256, modelStateRevision: context.state.revision } };
}
async function exportRoot(jobDir: string) {
  const job = await realpath(jobDir), metadata = await realpath(path.join(job, 'metadata'));
  const inside = (dir: string) => { const rel = path.relative(job, dir); if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw new Error('Invalid RDF directory'); };
  inside(metadata);
  const root = path.join(metadata, 'instance-rdf');
  await mkdir(root, { recursive: true }); inside(await realpath(root));
  if ((await lstat(root)).isSymbolicLink()) throw new Error('Linked RDF directory');
  return root;
}
async function readExport(jobDir: string, revision: string, turtleSha256?: string) {
  const relative = 'metadata/instance-rdf/' + revision;
  const evidenceBytes = await fileWithin(jobDir, relative + '/evidence.json', MAXIMUM_RDF_EVIDENCE_BYTES);
  const evidence = JSON.parse(evidenceBytes.toString('utf8'));
  let software: SemanticSoftware | null = null, softwareBytes: Buffer | null = null;
  if (evidence.software !== undefined) {
    if (!isSemanticExportSoftwareReference(evidence.software)) throw new Error('Damaged RDF software reference');
    softwareBytes = await fileWithin(jobDir, relative + '/software.json', SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
    const value: unknown = JSON.parse(softwareBytes.toString('utf8'));
    if (!isSemanticSoftware(value) || hash(softwareBytes) !== evidence.software.sha256 || value.identitySha256 !== evidence.software.identitySha256
      || hash(semanticSoftwareContent(value)) !== value.identitySha256) throw new Error('Damaged RDF software evidence'); software = value;
  }
  const turtle = await fileWithin(jobDir, relative + '/instances.ttl', 16 * 1024 * 1024);
  if (evidence.schemaVersion !== 'sodpub-instance-rdf-export-1' || evidence.preview?.revision !== revision || (turtleSha256 !== undefined && evidence.preview.turtleSha256 !== turtleSha256) || hash(turtle) !== evidence.preview.turtleSha256) throw new Error('Damaged RDF export');
  if (typeof evidence.actor !== 'string' || !evidence.actor.trim() || evidence.actor.length > 200 || typeof evidence.timestamp !== 'string'
    || evidence.timestamp.length > 40 || !Number.isFinite(Date.parse(evidence.timestamp)) || !Number.isSafeInteger(evidence.preview.triples) || evidence.preview.triples < 0
    || evidence.preview.bytes !== turtle.length || typeof evidence.preview.methodVersion !== 'string' || evidence.preview.methodVersion.length > 100) throw new Error('Damaged RDF export summary');
  const policy = normalizeCombinedGraphPolicy(evidence.preview.graphPolicy);
  if (JSON.stringify(policy) !== JSON.stringify(evidence.preview.graphPolicy)) throw new Error('Damaged graph policy evidence');
  if (policy && (evidence.preview.exportable !== true || JSON.stringify(evidence.preview.graphPolicyAssessment) !== JSON.stringify(assessCombinedGraphPolicy(evidence.preview.combinedRelations, policy)) || evidence.preview.graphPolicyAssessment.passed !== true)) throw new Error('Damaged graph policy assessment');
  if (evidence.operation !== undefined && (!evidence.operation || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(evidence.operation.operationId)
    || typeof evidence.operation.rationale !== 'string' || !evidence.operation.rationale.trim() || evidence.operation.rationale.length > 2000
    || evidence.operation.verifiedActor !== undefined && (!isVerifiedActor(evidence.operation.verifiedActor) || principalActor(evidence.operation.verifiedActor) !== evidence.actor))) throw new Error('Damaged RDF operation evidence');
  return { evidence, evidenceBytes, turtle, evidenceSha256: hash(evidenceBytes), software, softwareBytes };
}
/** Read exact existing export bytes only. Does not create an export directory or perform current-model assessment. */
export const readRetainedInstanceRdfUnlocked = (jobDir: string, revision: string) => {
  if (!/^[a-f0-9]{64}$/.test(revision)) throw new Error('Invalid retained RDF revision'); return readExport(jobDir, revision);
};
export const previewInstanceRdf = (jobDir: string, input: Record<string, unknown> = {}) => withTargetRelationLocks(jobDir, async () => (await prepare(jobDir, normalizeCombinedGraphPolicy(input.graphPolicy))).preview);
/** Caller must hold source and all current target locks through withTargetRelationLocks. */
export const previewInstanceRdfUnlocked = async (jobDir: string, graphPolicy?: CombinedGraphPolicy) => (await prepare(jobDir, graphPolicy)).preview;
/** Internal composition only: caller must hold source and every current target metadata lock. No writes. */
export const prepareInstanceRdfUnlocked = prepare;

export type InstanceRdfHistoryEntry = {
  revision: string; status: 'current' | 'stale' | 'unassessed' | 'damaged'; actor?: string; timestamp?: string;
  graphPolicy?: CombinedGraphPolicy; triples?: number; bytes?: number; turtleSha256?: string; evidenceSha256?: string; generator?: string;
};
async function historyUnlocked(jobDir: string, checkCurrent: boolean, signal?: AbortSignal, onCurrent?: (binding: Awaited<ReturnType<typeof prepare>>['binding']) => void,
  onRetained?: (binding: { revision: string; evidenceSha256: string; turtleSha256: string }) => void) {
  signal?.throwIfAborted();
  const job = await realpath(jobDir), root = path.join(job, 'metadata', 'instance-rdf');
  const info = await lstat(root).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (!info) return { schemaVersion: 'sodpub-instance-rdf-history-1' as const, total: 0, entries: [] as InstanceRdfHistoryEntry[] };
  const relative = path.relative(job, await realpath(root));
  if (!info.isDirectory() || info.isSymbolicLink() || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid RDF history directory');
  const revisions = (await readdir(root)).filter(name => /^[a-f0-9]{64}$/.test(name)).sort();
  if (revisions.length > 20) throw new Error('Too many retained RDF export revisions');
  const entries: InstanceRdfHistoryEntry[] = [];
  const current = new Map<string, Awaited<ReturnType<typeof prepare>>['preview'] | null>();
  for (const revision of revisions) {
    signal?.throwIfAborted();
    let receipt: Awaited<ReturnType<typeof readExport>>;
    try {
      const directory = await lstat(path.join(root, revision));
      if (!directory.isDirectory() || directory.isSymbolicLink()) throw new Error('Invalid export directory');
      receipt = await readExport(jobDir, revision);
      const { actor, timestamp, preview } = receipt.evidence;
      if (typeof actor !== 'string' || !actor.trim() || actor.length > 200 || typeof timestamp !== 'string' || timestamp.length > 40 || !Number.isFinite(Date.parse(timestamp))
        || !Number.isSafeInteger(preview.triples) || preview.triples < 0 || !Number.isSafeInteger(preview.bytes) || preview.bytes !== Buffer.byteLength(receipt.turtle)
        || typeof preview.methodVersion !== 'string' || preview.methodVersion.length > 100) throw new Error('Damaged history summary');
    } catch { signal?.throwIfAborted(); entries.push({ revision, status: 'damaged' }); continue; }
    const { actor, timestamp, preview } = receipt.evidence;
    onRetained?.({ revision, evidenceSha256: receipt.evidenceSha256, turtleSha256: preview.turtleSha256 });
    const graphPolicy = normalizeCombinedGraphPolicy(preview.graphPolicy), key = JSON.stringify(graphPolicy) ?? 'default';
    if (checkCurrent && !current.has(key)) {
      let binding: Awaited<ReturnType<typeof prepare>>['binding'] | undefined;
      try { const assessed = await prepare(jobDir, graphPolicy); current.set(key, assessed.preview); binding = assessed.binding; } catch { signal?.throwIfAborted(); current.set(key, null); }
      if (binding) onCurrent?.(binding);
    }
    signal?.throwIfAborted();
    const live = current.get(key);
    const status = !live ? 'unassessed' : live.revision === revision && live.turtleSha256 === preview.turtleSha256 && live.exportable !== false ? 'current' : 'stale';
    entries.push({ revision, status, actor, timestamp, ...(graphPolicy ? { graphPolicy } : {}), triples: preview.triples, bytes: preview.bytes,
      turtleSha256: preview.turtleSha256, evidenceSha256: receipt.evidenceSha256, generator: preview.methodVersion });
  }
  entries.sort((a, b) => (b.timestamp ? Date.parse(b.timestamp) : -Infinity) - (a.timestamp ? Date.parse(a.timestamp) : -Infinity) || a.revision.localeCompare(b.revision));
  return { schemaVersion: 'sodpub-instance-rdf-history-1' as const, total: entries.length, entries };
}
/** Caller owns source/target locks for current checks, or the source lock for retained-only reads. */
export const readInstanceRdfHistoryUnlocked = historyUnlocked;
/** Retained evidence stays inspectable when current target/model validation is unavailable. Never nests locks. */
export async function readInstanceRdfHistory(jobDir: string) {
  try { return await withTargetRelationLocks(jobDir, () => historyUnlocked(jobDir, true)); }
  catch { return withMetadataLock(jobDir, () => historyUnlocked(jobDir, false)); }
}
export const exportInstanceRdf = (jobDir: string, input: Record<string, unknown>) => withTargetRelationLocks(jobDir, async () => {
  const result = await exportInstanceRdfUnlocked(jobDir, input);
  return { revision: result.revision, alreadyExported: result.alreadyExported };
});
/** Internal retained execution; source and target locks must already be held. */
export async function exportInstanceRdfUnlocked(jobDir: string, input: Record<string, unknown>, operation?: { operationId: string; rationale: string; verifiedActor?: VerifiedActor }, step?: (event: string) => Promise<void>) {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200) throw new Error('Export confirmation and actor required');
  if (operation && (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(operation.operationId)
    || typeof operation.rationale !== 'string' || !operation.rationale.trim() || operation.rationale.length > 2000
    || operation.verifiedActor !== undefined && (!isVerifiedActor(operation.verifiedActor) || principalActor(operation.verifiedActor) !== input.actor))) throw new Error('Invalid RDF operation identity');
  const graphPolicy = normalizeCombinedGraphPolicy(input.graphPolicy);
  await step?.('rdf-validating-models');
  const result = await prepare(jobDir, graphPolicy);
  if (input.revision !== result.preview.revision) throw new MetadataRevisionConflict('RDF preview changed');
  enforceCombinedGraphPolicy(result.preview.combinedRelations, graphPolicy);
  const root = await exportRoot(jobDir), target = path.join(root, result.preview.revision);
  const exists = await lstat(target).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (exists) {
    if (!exists.isDirectory() || exists.isSymbolicLink()) throw new Error('Invalid RDF export directory');
    const retained = await readExport(jobDir, result.preview.revision, result.preview.turtleSha256);
    if (JSON.stringify(retained.evidence.preview.graphPolicy) !== JSON.stringify(graphPolicy)) throw new Error('Retained graph policy differs from confirmation');
    return { revision: result.preview.revision, alreadyExported: true, turtleSha256: result.preview.turtleSha256, evidenceSha256: retained.evidenceSha256, bytes: result.preview.bytes, triples: result.preview.triples };
  }
  if ((await readdir(root)).filter(name => /^[a-f0-9]{64}$/.test(name)).length >= 20) throw new Error('At most 20 RDF exports per job');
  const software = await captureSemanticReplaySoftware(), softwareText = JSON.stringify(software, null, 2) + '\n';
  const evidenceText = JSON.stringify({ schemaVersion: 'sodpub-instance-rdf-export-1', actor: input.actor.trim(), timestamp: new Date().toISOString(), preview: result.preview,
    software: { path: 'software.json', sha256: hash(softwareText), identitySha256: software.identitySha256 }, ...(operation ? { operation } : {}) }, null, 2);
  if (Buffer.byteLength(evidenceText) > MAXIMUM_RDF_EVIDENCE_BYTES) throw new Error('Serialized RDF evidence exceeds 2 MiB');
  const temporary = path.join(root, randomUUID() + '.tmp');
  await markPackageStale(jobDir, 'Instance RDF generated; refresh ZIP to include export evidence');
  await step?.('rdf-writing-export');
  await mkdir(temporary);
  try {
    await writeFile(path.join(temporary, 'instances.ttl'), result.turtle, { flag: 'wx' });
    await writeFile(path.join(temporary, 'evidence.json'), evidenceText, { flag: 'wx' });
    await writeFile(path.join(temporary, 'software.json'), softwareText, { flag: 'wx', mode: 0o600 });
    if ((await captureSemanticReplaySoftware()).identitySha256 !== software.identitySha256) throw new Error('RDF software files/runtime changed during retention');
    await step?.('rdf-committing-export');
    await rename(temporary, target);
  } finally {
    await rm(path.join(temporary, 'instances.ttl'), { force: true });
    await rm(path.join(temporary, 'evidence.json'), { force: true });
    await rm(path.join(temporary, 'software.json'), { force: true });
    await rmdir(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
  await step?.('rdf-verifying-export');
  const retained = await readExport(jobDir, result.preview.revision, result.preview.turtleSha256);
  if (retained.evidenceSha256 !== hash(evidenceText)) throw new Error('RDF receipt changed after commit');
  return { revision: result.preview.revision, alreadyExported: false, turtleSha256: result.preview.turtleSha256, evidenceSha256: retained.evidenceSha256, bytes: result.preview.bytes, triples: result.preview.triples };
}
export const downloadInstanceRdf = (jobDir: string, revision: unknown) => withTargetRelationLocks(jobDir, async () => {
  if (typeof revision !== 'string' || !/^[a-f0-9]{64}$/.test(revision)) throw new Error('Invalid RDF revision');
  const retained = await readExport(jobDir, revision);
  const graphPolicy = normalizeCombinedGraphPolicy(retained.evidence.preview.graphPolicy);
  if (JSON.stringify(graphPolicy) !== JSON.stringify(retained.evidence.preview.graphPolicy)) throw new Error('Damaged graph policy evidence');
  const current = await prepare(jobDir, graphPolicy);
  if (revision !== current.preview.revision) throw new MetadataRevisionConflict('RDF export is stale; generate the current revision');
  enforceCombinedGraphPolicy(current.preview.combinedRelations, graphPolicy);
  if (retained.evidence.preview.turtleSha256 !== current.preview.turtleSha256) throw new Error('RDF evidence does not match current data');
  return retained.turtle;
});
