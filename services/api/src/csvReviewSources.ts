import path from 'node:path';
import { lstat, realpath } from 'node:fs/promises';
import { CSV_REVIEW_LIMITS as limits, csvReviewJobId, isCsvReviewSuggestion, csvReviewSuggestion, isCsvReviewPage, isJobManifest,
  type CsvReviewContext, type CsvReviewSuggestion, type CsvReviewDraft, type CsvReviewPage, type CsvReviewWorkspaceObservation, type ReviewDecision } from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { hashArchiveFile } from './archivalFiles.js';
import type { JobExecutor } from './jobExecution.js';
export class CsvReviewError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export type CsvReviewSource = Awaited<ReturnType<ReturnType<typeof createCsvReviewSources>['load']>>;
export function createCsvReviewSources(dataDir: string, executor: JobExecutor) {
  type Cached = { key: string; suggestions: CsvReviewSuggestion[]; original: { bytes: number; sha256: string }; proof: { bytes: number; sha256: string };
    decisions: Map<string, ReviewDecision & { applied?: boolean }> | null };
  let cached: Cached | null = null;
  const fileKey = async (file: string) => {
    const s = await lstat(file); if (!s.isFile() || s.isSymbolicLink() || s.nlink !== 1) throw new CsvReviewError('csv-review-file-unsafe', 503);
    return [s.dev, s.ino, s.size, s.mtimeMs];
  };
  const load = async (jobId: string, signal: AbortSignal, fresh = false) => {
    if (!csvReviewJobId(jobId)) throw new CsvReviewError('csv-review-job-invalid', 400);
    const base = await realpath(dataDir), root = path.join(base, jobId); await runtimeDirectory(root);
    const manifest = (await runtimeJson(path.join(root, 'manifest.json'), signal, 4 * 1024 * 1024)).value;
    if (!isJobManifest(manifest) || manifest.jobId !== jobId) throw new CsvReviewError('csv-review-phase-unavailable');
    const output = path.join(root, 'sodpub-output'), suggestionsFile = path.join(output, 'provenance', 'suggestions.json'), originalFile = path.join(output, 'original', 'dataset.csv'),
      decisionsFile = path.join(output, 'provenance', 'review-decisions.json');
    await runtimeDirectory(path.dirname(suggestionsFile)); await runtimeDirectory(path.dirname(originalFile));
    const key = JSON.stringify([jobId, manifest.status, await fileKey(suggestionsFile), await fileKey(originalFile), manifest.status === 'completed' ? await fileKey(decisionsFile) : null]);
    let data = !fresh && cached?.key === key ? cached : null;
    if (!data) {
      const read = await runtimeJson(suggestionsFile, signal, limits.sourceBytes);
      if (!Array.isArray(read.value) || read.value.length > limits.suggestions) throw new CsvReviewError('csv-review-source-invalid', 503);
      const suggestions: CsvReviewSuggestion[] = [], ids = new Set<string>();
      for (const v of read.value) { signal.throwIfAborted(); if (!isCsvReviewSuggestion(v) || ids.has(v.id)) throw new CsvReviewError('csv-review-source-invalid', 503); ids.add(v.id); suggestions.push(csvReviewSuggestion(v)); }
      const original = await hashArchiveFile(originalFile, limits.csvBytes); signal.throwIfAborted();
      let decisions: Cached['decisions'] = null;
      if (manifest.status === 'completed') {
        const saved = (await runtimeJson(decisionsFile, signal, limits.submissionBytes)).value;
        if (!Array.isArray(saved) || saved.length !== suggestions.length) throw new CsvReviewError('csv-review-ledger-invalid', 503);
        decisions = new Map();
        for (const v of saved) {
          signal.throwIfAborted();
          if (!object(v) || typeof v.suggestionId !== 'string' || !ids.has(v.suggestionId) || decisions.has(v.suggestionId) || typeof v.accepted !== 'boolean'
            || !(v.rationale === undefined || typeof v.rationale === 'string') || !(v.newValue === undefined || typeof v.newValue === 'string') || !(v.applied === undefined || typeof v.applied === 'boolean')) throw new CsvReviewError('csv-review-ledger-invalid', 503);
          decisions.set(v.suggestionId, { suggestionId: v.suggestionId, accepted: v.accepted, ...(v.rationale === undefined ? {} : { rationale: v.rationale }),
            ...(v.newValue === undefined ? {} : { newValue: v.newValue }), ...(v.applied === undefined ? {} : { applied: v.applied }) });
        }
      }
      data = { key, suggestions, original, proof: { bytes: read.bytes, sha256: read.sha256 }, decisions }; cached = data;
    }
    const policy = executor.initialPolicy(); let policyCurrent = true, phase: CsvReviewContext['phase'] = manifest.status === 'completed' ? 'completed' : manifest.status === 'awaiting_review' ? 'awaiting_review' : 'processing';
    try { const state = await executor.inspect(jobId); if (state.managed && (!('implementation' in state) || state.implementation !== policy.implementation
      || !('sourceSha256' in state) || state.sourceSha256 !== data.original.sha256 || !('title' in state) || state.title !== manifest.title || !('description' in state) || state.description !== manifest.description
      || manifest.status === 'awaiting_review' && state.phase !== 'awaiting_review')) policyCurrent = false;
      if (state.managed && 'engine' in state && (state.engine === 'local' || state.engine === 'zeebe')) policy.engine = state.engine;
      if (manifest.status !== 'completed' && state.managed && 'operation' in state && state.operation === 'complete') phase = 'processing'; }
    catch { policyCurrent = false; }
    const context: CsvReviewContext = { jobId, revision: hash(JSON.stringify([jobId, data.proof, data.original])), suggestions: data.proof, original: data.original,
      total: data.suggestions.length, phase, policyCurrent, implementation: policy.implementation };
    return { base, root, manifest, context, policy, suggestions: data.suggestions, decisions: data.decisions };
  };
  return { load, page(source: Awaited<ReturnType<typeof load>>, offset: number, limit: number, workspace: CsvReviewWorkspaceObservation | null = null, drafts?: Map<string, CsvReviewDraft>): CsvReviewPage {
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > source.suggestions.length || !Number.isSafeInteger(limit) || limit < 1 || limit > limits.maximumPage) throw new CsvReviewError('csv-review-page-invalid', 400);
    const value: CsvReviewPage = { schemaVersion: 'sodpub-csv-review-page-1', context: source.context, observedAt: new Date().toISOString(), offset, limit,
      rows: source.suggestions.slice(offset, offset + limit).map(suggestion => ({ suggestion, draft: drafts?.get(suggestion.id) ?? null, savedDecision: source.decisions?.get(suggestion.id) ?? null })), workspace };
    if (!isCsvReviewPage(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new CsvReviewError('csv-review-page-too-large', 413); return value;
  } };
}
