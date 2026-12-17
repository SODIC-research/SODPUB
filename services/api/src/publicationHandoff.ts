import { publicRdfSelection } from '@sodpub/core';
import { createPipelinePaths, loadManifest, PUBLICATION_HANDOFF_VERSION as version, PUBLICATION_HANDOFF_LIMITS as limits,
  publicationHandoffContent, isPublicationHandoff, localPublicationTarget, publicationNeedsInspection, portalHttpUrl,
  type PublicationHandoff, type PublicationHandoffTrack, type LocalOperationPage } from '@sodpub/core';
import { archiveDigest as digest } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { readFinalPublicationDecision } from './signoff.js';
import { readCkanPreviewFromLockedJob } from './ckan.js';
import { readPiveauPreviewFromLockedJob } from './piveau.js';
import { readPublicDistributionPreviewUnlocked } from './publicDistribution.js';
import { readPortalTargetsFromLockedJob } from './portalTargets.js';
import { createPublicationPayloadSnapshot } from './publicationPayloadFiles.js';

const active = new Set<string>();
export class PublicationHandoffBusy extends Error { constructor() { super('publication-handoff-busy'); } }
const stamp = () => new Date().toISOString();
const blank = (jobId: string, jobStatus: string): PublicationHandoff => ({ schemaVersion: version, jobId, jobStatus, observedAt: stamp(), revision: '', state: 'unknown', reasons: [], actions: [], source: null,
  configuration: { state: 'not-read', selectionRevision: null, catalogRevision: null },
  operations: { state: 'not-read', observedAt: null, accepting: null, pending: 0, dependencies: 0, items: [] },
  tracks: (['distribution', 'ckan', 'piveau'] as const).map(id => ({ id, state: 'not-read', previewRevision: null, reasons: [], destination: null, publicUrl: null, managedDistribution: null })),
  scope: { optionalTrack: true, approvalsGranted: false, networkRequests: false, filesWritten: false, sourceRowsIncluded: false,
    fileSnapshot: 'eight-publisher-payload-files-only', preflight: 'existing-publisher-rules', queueInputCurrency: 'publisher-preview-only',
    history: 'retained-api-publication-operations-only', publicVerification: 'historical-journal-only-not-current', ownership: 'not-read' } });
const seal = (value: PublicationHandoff) => {
  value.observedAt = stamp(); value.revision = digest(publicationHandoffContent(value));
  if (!isPublicationHandoff(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new Error('publication-handoff-contract-unavailable'); return value;
};
function recordOperations(value: PublicationHandoff, page: LocalOperationPage | undefined) {
  const complete = page?.selection?.filter === 'all' && page.selection.hasMore === false && page.selection.matching === page.items.length
    && page.items.length <= limits.operations && page.items.every(item => item.record.jobId === value.jobId);
  value.operations = { state: complete && page?.healthy ? 'available' : 'unavailable', observedAt: page?.observedAt ?? null, accepting: page?.accepting ?? null,
    pending: page ? page.items.filter(item => ['queued', 'running'].includes(item.record.phase)).length : 0, dependencies: page?.dependencies?.length ?? 0,
    items: complete ? page!.items.flatMap(item => {
      const r = item.record, target = localPublicationTarget(r.kind); if (!target) return [];
      const p = r.result?.publication, preview = value.tracks.find(t => t.id === target)!.previewRevision;
      return [{ operationId: r.operationId, target, phase: r.phase, createdAt: r.createdAt, updatedAt: r.updatedAt, attemptId: p?.attemptId ?? null,
        outcome: p?.outcome ?? null, effects: r.remoteEffects ?? null, inspectionRequired: publicationNeedsInspection(r),
        previewRelation: r.input.publicRdf || preview === null ? 'not-assessed' as const : preview === r.input.publication?.revision ? 'matches' as const : 'differs' as const,
        publicVerification: target === 'distribution' ? p?.publicVerification ?? null : null,
        publicCsvSha256: target === 'distribution' ? p?.publicCsvSha256 ?? null : null, publicCsvBytes: target === 'distribution' ? p?.publicCsvBytes ?? null : null,
        ...(r.input.publicRdf ? { publicRdf: { selection: publicRdfSelection(r.input.publicRdf), sha256: p?.publicRdfSha256 ?? null, bytes: p?.publicRdfBytes ?? null } } : {}) }];
    }) : [] };
}
function deferred(value: PublicationHandoff): boolean {
  if (value.jobStatus !== 'completed') { value.state = 'waiting'; value.reasons = ['csv-completion-required']; value.actions = [value.jobStatus === 'awaiting_review' ? 'review' : 'execution']; return true; }
  if (value.operations.state !== 'available') { value.state = 'unknown'; value.reasons = ['operation-coordinator-unavailable']; value.actions = ['operations']; return true; }
  if (value.operations.pending || value.operations.dependencies) { value.state = 'pending'; value.reasons = ['operation-or-dependency-pending']; value.actions = ['operations']; return true; }
  if (!value.operations.accepting) { value.state = 'blocked'; value.reasons = ['operation-coordinator-not-accepting']; value.actions = ['operations']; return true; }
  return false;
}
function classify(value: PublicationHandoff) {
  if (deferred(value)) return;
  if (value.configuration.state !== 'matched') { value.state = 'unknown'; value.reasons = ['target-configuration-unconfirmed']; value.actions = ['portal-targets']; return; }
  if (value.operations.items.some(o => o.inspectionRequired)) { value.state = 'attention'; value.reasons = ['publication-inspection-required']; value.actions = ['operations']; return; }
  const available = value.tracks.filter(t => t.state === 'ready');
  value.state = available.length ? 'action-available' : value.tracks.some(t => t.state === 'unknown') ? 'unknown' : 'blocked';
  value.reasons = [available.length ? 'local-publisher-action-available' : value.state === 'unknown' ? 'publisher-evidence-unavailable' : 'publisher-prerequisites-required'];
  const actions = new Set<PublicationHandoff['actions'][number]>();
  for (const track of value.tracks) {
    if (track.state === 'ready') actions.add(track.id);
    for (const reason of track.reasons) {
      if (reason.includes('signoff') || reason.includes('rationale') || reason.includes('reviewer')) actions.add('approvals');
      else if (reason === 'publisher-job-binding-unavailable') actions.add('metadata');
      else if (reason === 'distribution-metadata-url-mismatch' || reason.includes('metadata') || reason.includes('distribution-rdf-mismatch')) actions.add('metadata');
      else if (reason.startsWith('piveau-managed-distribution-')) actions.add('distribution');
      else if (reason.includes('additional-distribution-')) {
        actions.add('metadata'); if (reason.includes('-hosting:') && !reason.endsWith(':csv-format-required')) actions.add('distribution');
      }
      else if (reason.startsWith('ckan-') || reason.startsWith('piveau-')) actions.add('portal-targets');
      else if (reason.startsWith('distribution-')) actions.add('distribution');
    }
    if (track.state === 'unknown') actions.add(track.id);
  }
  if (!actions.size) actions.add('metadata'); value.actions = [...actions];
}

/** Explicit selected-job local handoff. No new publication policy, portal request, approval or persistent write. */
export async function readPublicationHandoff(options: { dataDir: string; jobId: string; signal: AbortSignal; observeOperations?: () => LocalOperationPage }) {
  const jobDir = createPipelinePaths(options.dataDir, options.jobId).jobDir;
  if (active.has(jobDir) || active.size >= limits.concurrent) throw new PublicationHandoffBusy(); active.add(jobDir);
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.deadlineMs)]);
  const operations = () => { signal.throwIfAborted(); try { return options.observeOperations?.(); } catch { return undefined; } };
  try {
    const initial = blank(options.jobId, (await loadManifest(options.dataDir, options.jobId)).status); recordOperations(initial, operations());
    if (deferred(initial)) return seal(initial);
    return await withMetadataLock(jobDir, async () => {
      signal.throwIfAborted(); const value = blank(options.jobId, (await loadManifest(options.dataDir, options.jobId)).status); recordOperations(value, operations());
      if (deferred(value)) return seal(value);
      const files = createPublicationPayloadSnapshot(jobDir, signal);
      try {
        let before: Awaited<ReturnType<typeof readPortalTargetsFromLockedJob>> | undefined;
        try { before = await readPortalTargetsFromLockedJob(jobDir, options.jobId); } catch { /* Preserve unknown configuration without substituting another target. */ }
        let sourceBound = false;
        try {
          const originals = await Promise.all([files.read('metadata-stewardship/publication-metadata-draft.json'), files.read('approval/signoff-ledger.json')]);
          sourceBound = originals.every(bytes => { const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
            return !!value && typeof value === 'object' && !Array.isArray(value) && (value as Record<string, unknown>).jobId === options.jobId; });
        } catch { signal.throwIfAborted(); }
        let decision: Awaited<ReturnType<typeof readFinalPublicationDecision>> | undefined;
        try { signal.throwIfAborted(); if (sourceBound) { decision = await readFinalPublicationDecision(jobDir); if (decision.jobId !== options.jobId) sourceBound = false; } } catch { signal.throwIfAborted(); }
        for (const track of value.tracks) {
          signal.throwIfAborted();
          if (!sourceBound) { track.state = 'unknown'; track.reasons = ['publisher-job-binding-unavailable']; continue; }
          try {
            if (track.id === 'distribution') {
              const preview = await readPublicDistributionPreviewUnlocked(jobDir, options.jobId, files.read);
              track.previewRevision = preview.revision; track.reasons = [...new Set(preview.blockingReasons)]; track.publicUrl = preview.target?.publicUrl ?? null;
              track.state = preview.readyForPublication ? 'ready' : 'blocked';
            } else {
              const preview = track.id === 'ckan' ? await readCkanPreviewFromLockedJob(jobDir, decision, files.read) : await readPiveauPreviewFromLockedJob(jobDir, decision, files.read);
              track.previewRevision = preview.revision; track.reasons = [...new Set(preview.blockingReasons)]; track.state = preview.readyForPublication ? 'ready' : 'blocked';
              track.destination = { mode: preview.portalTarget ? 'explicit-profile' : 'implicit-environment', binding: preview.portalTarget ?? null,
                target: preview.target, catalogue: 'catalogue' in preview ? preview.catalogue : null };
              if ('distributionHosting' in preview) { track.managedDistribution = preview.distributionHosting; track.publicUrl = portalHttpUrl(preview.distributionUrl) ? preview.distributionUrl : null; }
              const choice = before?.choices[track.id], binding = preview.portalTarget;
              if (before && (choice ? !binding || binding.profileId !== choice.profileId || binding.configurationSha256 !== choice.configurationSha256 || binding.selectionRevision !== before.selectionRevision : !!binding)) throw new Error('target-configuration-changed');
            }
          } catch {
            signal.throwIfAborted(); Object.assign(track, { state: 'unknown', previewRevision: null, reasons: ['publisher-preview-unavailable'], destination: null, publicUrl: null, managedDistribution: null });
          }
        }
        signal.throwIfAborted();
        try {
          const after = await readPortalTargetsFromLockedJob(jobDir, options.jobId);
          value.configuration = { state: before && before.revision === after.revision ? 'matched' : before ? 'changed' : 'unavailable',
            selectionRevision: after.selectionRevision, catalogRevision: after.catalogRevision };
        } catch { value.configuration.state = 'unavailable'; }
        value.source = await files.snapshot(); value.scope.ownership = 'cooperating-source-lock';
        recordOperations(value, operations()); classify(value); signal.throwIfAborted(); return seal(value);
      } finally { await files.settle(); }
    });
  } finally { active.delete(jobDir); }
}
