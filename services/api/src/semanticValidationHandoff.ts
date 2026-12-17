import { readdir } from 'node:fs/promises';
import { SEMANTIC_VALIDATION_HANDOFF_VERSION, SEMANTIC_VALIDATION_HANDOFF_LIMITS as limits,
  type SemanticValidationHandoff, type SemanticValidationEntry, type SemanticValidationExport } from '@sodpub/core';
import { shaclDirectory, shaclUuid, profileInventory, readShaclAssessment, ShaclObservationReadLimit } from './instanceShaclStore.js';

/** Caller retains the semantic workflow's source lock. Check original artifacts; never execute shapes or choose a winning profile/result. */
export async function readSemanticValidationHandoffUnlocked(jobDir: string, exports: readonly SemanticValidationExport[], signal: AbortSignal,
  budget = { remaining: limits.readBytes }): Promise<SemanticValidationHandoff> {
  const options = { signal, budget };
  const common = () => ({ schemaVersion: SEMANTIC_VALIDATION_HANDOFF_VERSION, reservedReadBytes: limits.readBytes - budget.remaining,
    scope: 'checked-retained-inputs-no-engine-run-profile-selection-or-publication-gate' as const });
  try {
    signal.throwIfAborted();
    const profiles = await profileInventory(jobDir, options), directory = await shaclDirectory(jobDir, 'assessments');
    const names = directory ? await readdir(directory) : [];
    if (names.length > limits.attempts || names.some(name => !shaclUuid(name))) throw new Error('Invalid assessment inventory');
    const entries: SemanticValidationEntry[] = [];
    for (const attemptId of names.sort()) {
      signal.throwIfAborted();
      try {
        const observed = await readShaclAssessment(jobDir, attemptId, options), { receipt, summary, receiptSha256 } = observed;
        const source = receipt.request.source, target = exports.find(e => e.revision === source.revision), profile = profiles.find(p => p.profileId === source.profileId);
        if (receipt.request.startedAt.length > 40 || receipt.status === 'completed' && !summary) throw new Error('Incomplete assessment summary');
        entries.push({ attemptId, status: receipt.status, receiptSha256, recordedAt: receipt.request.startedAt,
          source: { revision: source.revision, evidenceSha256: source.evidenceSha256, turtleSha256: source.turtleSha256, profileId: source.profileId, profileRecordSha256: source.profileRecordSha256 },
          result: summary ? { outcome: summary.outcome, complete: summary.complete, resultCount: summary.resultCount } : null,
          exportStatus: target?.status ?? 'missing', exportBinding: !target || target.status === 'damaged' ? 'unavailable'
            : target.evidenceSha256 === source.evidenceSha256 && target.turtleSha256 === source.turtleSha256 ? 'matched' : 'different',
          profileBinding: !profile ? 'missing' : profile.status === 'damaged' ? 'damaged' : profile.recordSha256 === source.profileRecordSha256 ? 'matched' : 'different' });
      } catch (error) {
        signal.throwIfAborted(); if (error instanceof ShaclObservationReadLimit) throw error;
        entries.push({ attemptId, status: 'damaged', receiptSha256: null, recordedAt: null, source: null, result: null,
          exportStatus: 'unknown', exportBinding: 'unavailable', profileBinding: 'unknown' });
      }
    }
    signal.throwIfAborted();
    return { ...common(), status: 'observed', reason: null, profiles: { total: profiles.length, available: profiles.filter(p => p.status === 'available').length, damaged: profiles.filter(p => p.status === 'damaged').length },
      attempts: { total: entries.length, started: entries.filter(e => e.status === 'started').length, completed: entries.filter(e => e.status === 'completed').length,
        failed: entries.filter(e => e.status === 'failed').length, damaged: entries.filter(e => e.status === 'damaged').length,
        boundToCurrentExport: entries.filter(e => e.status === 'completed' && e.exportBinding === 'matched' && e.exportStatus === 'current').length,
        outcomes: { conforming: entries.filter(e => e.result?.outcome === 'conforming').length, violations: entries.filter(e => e.result?.outcome === 'violations').length,
          'result-limit': entries.filter(e => e.result?.outcome === 'result-limit').length, 'no-data-focus': entries.filter(e => e.result?.outcome === 'no-data-focus').length } }, entries };
  } catch (error) {
    signal.throwIfAborted();
    return { ...common(), status: 'unavailable', reason: error instanceof ShaclObservationReadLimit ? 'read-budget-exceeded' : 'inventory-unavailable', profiles: null, attempts: null, entries: [] };
  }
}
