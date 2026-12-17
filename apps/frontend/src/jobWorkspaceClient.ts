import {isEvidenceProfile,type EvidenceProfileId} from '../../../packages/core/src/evidenceProfile.js';
import { ApiJsonReadError, fetchApiJson, readApiJsonBody } from './apiJsonRead.js';
import type { ReviewDecision, ReviewSuggestion } from './review.js';

export const JOB_WORKSPACE_LIMITS = { inventoryBytes: 16 * 1024 * 1024, reviewBytes: 32 * 1024 * 1024, manifestBytes: 4 * 1024 * 1024,
  jobs: 5000, suggestions: 250000, readDeadlineMs: 45_000, pollMs: 8000, mutationDeadlineMs: 180_000 } as const;
export type WorkspaceJob = { evidenceProfile?:EvidenceProfileId; jobId: string; status: string; title: string; description: string; originalFileName?: string; packagePath?: string | null; createdAt?: string; updatedAt?: string };
const statuses = ['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'];
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const nonnegative = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
function invalid(): never { throw new ApiJsonReadError('error'); }
/** Browser summary shape only, not full manifest integrity or execution/approval evidence. */
export function isWorkspaceJob(v: unknown): v is WorkspaceJob {
  return object(v) && (v.evidenceProfile===undefined||isEvidenceProfile(v.evidenceProfile)) && uuid(v.jobId) && typeof v.status === 'string' && statuses.includes(v.status) && typeof v.title === 'string' && typeof v.description === 'string'
    && (v.originalFileName === undefined || typeof v.originalFileName === 'string') && (v.packagePath === undefined || v.packagePath === null || typeof v.packagePath === 'string')
    && (v.createdAt === undefined || date(v.createdAt)) && (v.updatedAt === undefined || date(v.updatedAt));
}
export async function fetchWorkspaceJobs(base: string, headers: Record<string, string>, signal: AbortSignal) {
  const value = await fetchApiJson(base + '/api/jobs', headers, signal, JOB_WORKSPACE_LIMITS.inventoryBytes);
  if (!Array.isArray(value) || value.length > JOB_WORKSPACE_LIMITS.jobs) invalid();
  const ids = new Set<string>(), jobs: WorkspaceJob[] = [];
  for (const row of value) { signal.throwIfAborted(); if (!isWorkspaceJob(row) || ids.has(row.jobId)) invalid(); ids.add(row.jobId); jobs.push(row); }
  return jobs;
}
export async function readAcceptedJob(response: Response, signal: AbortSignal, expectedJobId?: string) {
  const job = await readApiJsonBody(response, signal, JOB_WORKSPACE_LIMITS.manifestBytes);
  if (!isWorkspaceJob(job) || expectedJobId !== undefined && job.jobId !== expectedJobId) invalid(); return job;
}
export function newerWorkspaceJob(current: WorkspaceJob, observed: WorkspaceJob) {
  if (current.jobId !== observed.jobId) return observed;
  return current.updatedAt && (!observed.updatedAt || Date.parse(current.updatedAt) > Date.parse(observed.updatedAt)) ? current : observed;
}
/** Complete original suggestions; completed jobs additionally require a bijective saved-decision join. No defaults become decisions. */
export async function fetchWorkspaceReview(base: string, job: WorkspaceJob, headers: Record<string, string>, signal: AbortSignal): Promise<ReviewSuggestion[]> {
  const root = base + '/api/jobs/' + job.jobId;
  const raw = await fetchApiJson(root + '/suggestions', headers, signal, JOB_WORKSPACE_LIMITS.reviewBytes);
  if (!Array.isArray(raw) || raw.length > JOB_WORKSPACE_LIMITS.suggestions) invalid();
  const suggestions: ReviewSuggestion[] = [], ids = new Set<string>();
  for (const v of raw) {
    signal.throwIfAborted();
    if (!object(v) || typeof v.id !== 'string' || !v.id || ids.has(v.id) || typeof v.column !== 'string' || !(v.rowIndex === null || nonnegative(v.rowIndex))
      || typeof v.oldValue !== 'string' || typeof v.newValue !== 'string' || typeof v.rule !== 'string' || typeof v.confidence !== 'number' || !Number.isFinite(v.confidence)
      || !(v.columnIndex === undefined || nonnegative(v.columnIndex)) || !(v.columnTitle === undefined || typeof v.columnTitle === 'string')
      || !(v.rules === undefined || Array.isArray(v.rules) && v.rules.every(x => typeof x === 'string')) || !(v.rationale === undefined || typeof v.rationale === 'string')) invalid();
    ids.add(v.id); suggestions.push({ id: v.id, column: v.column, rowIndex: v.rowIndex as number | null, oldValue: v.oldValue, newValue: v.newValue, rule: v.rule, confidence: v.confidence,
      ...(v.columnIndex === undefined ? {} : { columnIndex: v.columnIndex as number }), ...(v.columnTitle === undefined ? {} : { columnTitle: v.columnTitle as string }),
      ...(v.rules === undefined ? {} : { rules: v.rules as string[] }), ...(v.rationale === undefined ? {} : { rationale: v.rationale as string }) });
  }
  if (job.status !== 'completed') return suggestions;
  const saved = await fetchApiJson(root + '/artifact/provenance/review-decisions.json', headers, signal, JOB_WORKSPACE_LIMITS.reviewBytes);
  if (!Array.isArray(saved) || saved.length !== suggestions.length) invalid();
  const decisions = new Map<string, ReviewDecision>();
  for (const v of saved) {
    signal.throwIfAborted();
    if (!object(v) || typeof v.suggestionId !== 'string' || !ids.has(v.suggestionId) || decisions.has(v.suggestionId) || typeof v.accepted !== 'boolean'
      || !(v.newValue === undefined || typeof v.newValue === 'string') || !(v.rationale === undefined || typeof v.rationale === 'string') || !(v.applied === undefined || typeof v.applied === 'boolean')) invalid();
    decisions.set(v.suggestionId, { suggestionId: v.suggestionId, accepted: v.accepted, ...(v.newValue === undefined ? {} : { newValue: v.newValue as string }),
      ...(v.rationale === undefined ? {} : { rationale: v.rationale as string }), ...(v.applied === undefined ? {} : { applied: v.applied as boolean }) });
  }
  for (const suggestion of suggestions) { signal.throwIfAborted(); const decision = decisions.get(suggestion.id); if (!decision) invalid(); suggestion.reviewDecision = decision; }
  return suggestions;
}
