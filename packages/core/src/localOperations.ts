import type { VerifiedActor } from './identity.js';
import { stoppedOperationNeedsInspection, type LocalOperationStop, type LocalOperationCommitFence } from './localOperationStop.js';
import { normalizeCombinedGraphPolicy, type CombinedGraphPolicy } from './combinedGraphPolicy.js';
import type { LocalOperationCompositionInput, LocalOperationCompositionResult } from './localOperationComposition.js';
import type { PublicRdfOperationInput } from './publicRdfDistribution.js';

export const LOCAL_OPERATION_KINDS = ['metadata-validation', 'package-refresh', 'ckan-publication', 'piveau-publication', 'archive-create', 'instance-rdf-export', 'composed-rdf-retain', 'distribution-upload'] as const;
export const LOCAL_OPERATION_RDF_TARGET_LIMIT = 1000;
export type LocalOperationRdfInput = { revision: string; turtleSha256: string; targetJobIds: string[]; graphPolicy?: CombinedGraphPolicy };
export type LocalOperationDependency = { operationId: string; jobId: string; kind: 'instance-rdf-export' | 'composed-rdf-retain' | 'distribution-upload'; phase: 'queued' | 'running' };
export type LocalOperationKind = typeof LOCAL_OPERATION_KINDS[number];
export type LocalOperationPhase = 'queued' | 'running' | 'succeeded' | 'failed' | 'interrupted' | 'cancelled';
export const LOCAL_OPERATION_FILTERS = ['all', 'pending', 'needs-inspection'] as const;
export type LocalOperationFilter = typeof LOCAL_OPERATION_FILTERS[number];
export const LOCAL_OPERATION_LIMITS = { records: 2000, perJob: 100, recordBytes: 128 * 1024, history: 32 } as const;
export type LocalOperationPreview = {
  schemaVersion: 'sodpub-local-operation-preview-1'; jobId: string; kind: LocalOperationKind; observedAt: string;
  revision: string; draftRevision: string; fileCount: number; sourceBytes: number; inventorySha256: string;
  ready: boolean; reasons: string[]; implementation: string; profileLockSha256: string;
  identityPolicy: { requireVerified: boolean; distinctReviewers: boolean };
  publication?: { target: 'ckan' | 'piveau' | 'distribution'; revision: string };
  archival?: { revision: string };
  rdf?: LocalOperationRdfInput;
  composition?: LocalOperationCompositionInput;
  publicRdf?: PublicRdfOperationInput;
};
export type LocalOperation = {
  schemaVersion: 'sodpub-local-operation-1'; operationId: string; jobId: string; kind: LocalOperationKind;
  revision: string; implementation: string; requestSha256: string; actor: string; rationale: string;
  input: LocalOperationPreview;
  verifiedActor?: VerifiedActor; retryOf: string | null; uncertaintyAcknowledged: boolean;
  phase: LocalOperationPhase; createdAt: string; updatedAt: string; startedAt?: string; finishedAt?: string;
  remoteEffects?: 'not-started' | 'possible';
  history: Array<{ at: string; event: string }>;
  result?: { metadataConforms?: boolean; packageValid?: boolean; checkedArtifacts?: number; verifiedChecksums?: number; assessmentPath?: string;
    publication?: { target: 'ckan' | 'piveau' | 'distribution'; attemptId: string; outcome: 'completed' | 'accepted' | 'rejected' | 'uncertain'; remoteId: string | null; resourcesUploaded?: number; httpStatus?: number | null;
      publicVerification?: 'matched' | 'different' | 'unavailable'; publicCsvSha256?: string; publicCsvBytes?: number; publicRdfSha256?: string; publicRdfBytes?: number };
    archive?: { releaseId: string; sourceRevision: string; receiptSha256: string; archiveSha256: string; archiveBytes: number; fileCount: number; reused: boolean; auditRecorded: boolean };
    rdf?: { revision: string; turtleSha256: string; evidenceSha256: string; bytes: number; triples: number; alreadyExported: boolean; auditRecorded: boolean };
    composition?: LocalOperationCompositionResult };
  error?: { code: string; effects: 'none' | 'possible' }; auditRecorded?: boolean;
  cancellation?: { at: string; actor: string; rationale: string; verifiedActor?: VerifiedActor };
  stop?: LocalOperationStop;
  commitFence?: LocalOperationCommitFence;
  recoveryAcknowledgement?: { at: string; actor: string; rationale: string; verifiedActor?: VerifiedActor };
  publicationInspection?: { at: string; actor: string; rationale: string; verifiedActor?: VerifiedActor };
};
export type LocalOperationObservation = { record: LocalOperation; revision: string };
export type LocalOperationPage = {
  schemaVersion: 'sodpub-local-operation-page-1'; observedAt: string; accepting: boolean; healthy: boolean;
  queued: number; running: number; interrupted: number; retained: number;
  inspectionRequired?: number;
  stopRequested?: number;
  stoppedInspectionRequired?: number;
  selection?: { filter: LocalOperationFilter; matching: number; hasMore: boolean; nextBefore: string | null };
  dependencies?: LocalOperationDependency[];
  issues: Array<{ operationId: string | null; code: string }>;
  items: LocalOperationObservation[]; limits: typeof LOCAL_OPERATION_LIMITS;
};

export const localPublicationTarget = (kind: LocalOperationKind) => kind === 'ckan-publication' ? 'ckan' as const : kind === 'piveau-publication' ? 'piveau' as const : kind === 'distribution-upload' ? 'distribution' as const : null;
export const isPublicationOperation = (kind: LocalOperationKind) => localPublicationTarget(kind) !== null;
/** An inspection records operator review; it never changes the original execution/outcome. */
export function publicationNeedsInspection(record: LocalOperation) {
  if (!isPublicationOperation(record.kind) || record.publicationInspection) return false;
  return (['failed', 'interrupted', 'cancelled'].includes(record.phase) && (record.remoteEffects === 'possible' || record.remoteEffects === undefined && record.error?.effects === 'possible'))
    || (record.phase === 'succeeded' && (record.result?.publication?.outcome ?? 'uncertain') === 'uncertain');
}
export const canRetryLocalOperation = (record: LocalOperation) => record.kind !== 'distribution-upload' && (['failed', 'interrupted'].includes(record.phase)
  || (record.phase === 'cancelled' && record.stop?.status === 'stopped')
  || (record.phase === 'succeeded' && isPublicationOperation(record.kind) && ['rejected', 'uncertain'].includes(record.result?.publication?.outcome ?? 'uncertain')));
/** Inspection is an unresolved control observation, unlike an old failed assessment/execution. */
export const localOperationNeedsInspection = (record: LocalOperation) => publicationNeedsInspection(record)
  || (record.phase === 'interrupted' && !record.recoveryAcknowledgement) || stoppedOperationNeedsInspection(record);

/** Canonical structural binding shared by journal loading and browser display guards; not a signature. */
export function isLocalOperationRdfInput(value: unknown, jobId: string): value is LocalOperationRdfInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const input = value as LocalOperationRdfInput;
  const digest = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  if (Object.keys(input).some(key => !['revision', 'turtleSha256', 'targetJobIds', 'graphPolicy'].includes(key))
    || !digest(input.revision) || !digest(input.turtleSha256) || !Array.isArray(input.targetJobIds) || input.targetJobIds.length > LOCAL_OPERATION_RDF_TARGET_LIMIT
    || input.targetJobIds.some((id, index) => typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
      || id === jobId || index > 0 && input.targetJobIds[index - 1] >= id)) return false;
  try { return JSON.stringify(normalizeCombinedGraphPolicy(input.graphPolicy)) === JSON.stringify(input.graphPolicy); } catch { return false; }
}
