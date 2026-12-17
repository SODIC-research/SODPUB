import type { InstanceShaclResult } from './instanceShaclProtocol.js';
export const SEMANTIC_VALIDATION_HANDOFF_VERSION = 'sodpub-semantic-validation-handoff-1' as const;
export const SEMANTIC_VALIDATION_HANDOFF_LIMITS = { profiles: 20, attempts: 20, readBytes: 128 * 1024 * 1024 } as const;
export type SemanticValidationExport = { revision: string; status: 'current' | 'stale' | 'unassessed' | 'damaged'; turtleSha256: string | null; evidenceSha256: string | null };
export type SemanticValidationEntry = {
  attemptId: string; status: 'started' | 'completed' | 'failed' | 'damaged'; receiptSha256: string | null; recordedAt: string | null;
  source: null | { revision: string; evidenceSha256: string; turtleSha256: string; profileId: string; profileRecordSha256: string };
  result: null | Pick<InstanceShaclResult, 'outcome' | 'complete' | 'resultCount'>;
  exportStatus: SemanticValidationExport['status'] | 'missing' | 'unknown'; exportBinding: 'matched' | 'different' | 'unavailable';
  profileBinding: 'matched' | 'different' | 'missing' | 'damaged' | 'unknown';
};
export type SemanticValidationHandoff = {
  schemaVersion: typeof SEMANTIC_VALIDATION_HANDOFF_VERSION; status: 'observed' | 'unavailable'; reason: null | 'inventory-unavailable' | 'read-budget-exceeded';
  profiles: null | { total: number; available: number; damaged: number };
  attempts: null | { total: number; started: number; completed: number; failed: number; damaged: number; boundToCurrentExport: number;
    outcomes: Record<InstanceShaclResult['outcome'], number> };
  entries: SemanticValidationEntry[]; reservedReadBytes: number;
  scope: 'checked-retained-inputs-no-engine-run-profile-selection-or-publication-gate';
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = (v: unknown, max = 20): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const outcomes = ['conforming', 'violations', 'result-limit', 'no-data-focus'] as const;
/** Complete observation guard, including joins to the separately assessed export inventory. No graph or engine execution. */
export function isSemanticValidationHandoff(v: unknown, exports: readonly SemanticValidationExport[]): v is SemanticValidationHandoff {
  if (!object(v) || !exact(v, ['schemaVersion', 'status', 'reason', 'profiles', 'attempts', 'entries', 'reservedReadBytes', 'scope'])
    || v.schemaVersion !== SEMANTIC_VALIDATION_HANDOFF_VERSION || !['observed', 'unavailable'].includes(String(v.status))
    || !Array.isArray(v.entries) || v.entries.length > 20 || !count(v.reservedReadBytes, SEMANTIC_VALIDATION_HANDOFF_LIMITS.readBytes)
    || v.scope !== 'checked-retained-inputs-no-engine-run-profile-selection-or-publication-gate') return false;
  if (v.status === 'unavailable') return ['inventory-unavailable', 'read-budget-exceeded'].includes(String(v.reason)) && v.profiles === null && v.attempts === null && v.entries.length === 0;
  const p = v.profiles, a = v.attempts;
  if (v.reason !== null || !object(p) || !exact(p, ['total', 'available', 'damaged']) || !Object.values(p).every(n => count(n)) || p.total !== Number(p.available) + Number(p.damaged)
    || !object(a) || !exact(a, ['total', 'started', 'completed', 'failed', 'damaged', 'boundToCurrentExport', 'outcomes'])
    || !['total', 'started', 'completed', 'failed', 'damaged', 'boundToCurrentExport'].every(k => count(a[k])) || a.total !== v.entries.length
    || !object(a.outcomes) || !exact(a.outcomes, outcomes) || !Object.values(a.outcomes).every(n => count(n))
    || Object.values(a.outcomes).reduce<number>((sum,n) => sum + Number(n), 0) !== a.completed) return false;
  for (const row of v.entries) {
    if (!object(row) || !exact(row, ['attemptId', 'status', 'receiptSha256', 'recordedAt', 'source', 'result', 'exportStatus', 'exportBinding', 'profileBinding'])
      || typeof row.attemptId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(row.attemptId)
      || !['started', 'completed', 'failed', 'damaged'].includes(String(row.status))) return false;
    if (row.status === 'damaged') {
      if (row.receiptSha256 !== null || row.recordedAt !== null || row.source !== null || row.result !== null || row.exportStatus !== 'unknown' || row.exportBinding !== 'unavailable' || row.profileBinding !== 'unknown') return false;
      continue;
    }
    const source = row.source;
    if (!hash(row.receiptSha256) || typeof row.recordedAt !== 'string' || row.recordedAt.length > 40 || !Number.isFinite(Date.parse(row.recordedAt))
      || !object(source) || !exact(source, ['revision', 'evidenceSha256', 'turtleSha256', 'profileId', 'profileRecordSha256']) || !Object.values(source).every(hash)
      || !['matched', 'different', 'missing', 'damaged'].includes(String(row.profileBinding))) return false;
    const target = exports.find(e => e.revision === source.revision);
    const binding = !target || target.status === 'damaged' ? 'unavailable' : target.turtleSha256 === source.turtleSha256 && target.evidenceSha256 === source.evidenceSha256 ? 'matched' : 'different';
    if (row.exportStatus !== (target?.status ?? 'missing') || row.exportBinding !== binding) return false;
    if (row.status === 'completed') {
      if (!object(row.result) || !exact(row.result, ['outcome', 'complete', 'resultCount']) || !outcomes.includes(row.result.outcome as typeof outcomes[number])
        || typeof row.result.complete !== 'boolean' || !count(row.result.resultCount, Number.MAX_SAFE_INTEGER)
        || row.result.complete !== (row.result.outcome !== 'result-limit')) return false;
    } else if (row.result !== null) return false;
  }
  const rows = v.entries as SemanticValidationEntry[];
  return new Set(rows.map(r => r.attemptId)).size === rows.length
    && ['started', 'completed', 'failed', 'damaged'].every(k => a[k] === rows.filter(r => r.status === k).length)
    && outcomes.every(k => (a.outcomes as Record<string, unknown>)[k] === rows.filter(r => r.result?.outcome === k).length)
    && a.boundToCurrentExport === rows.filter(r => r.status === 'completed' && r.exportBinding === 'matched' && r.exportStatus === 'current').length;
}
