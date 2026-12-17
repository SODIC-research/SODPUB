import { LOCAL_OPERATION_FILTERS, LOCAL_OPERATION_KINDS, LOCAL_OPERATION_LIMITS, isPublicationOperation, localPublicationTarget, isLocalOperationRdfInput,
  type LocalOperationKind, type LocalOperationObservation, type LocalOperationPage, type LocalOperationPreview } from '../../../../packages/core/src/localOperations.js';
import { isVerifiedActor, principalActor } from '../../../../packages/core/src/identity.js';
import { isLocalOperationCompositionInput, isLocalOperationCompositionResult } from '../../../../packages/core/src/localOperationComposition.js';
import { isLocalOperationStopState } from '../../../../packages/core/src/localOperationStop.js';

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
export const operationUuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const sha = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max && Boolean(value.trim());
const at = (value: unknown) => typeof value === 'string' && value.length <= 80 && Number.isFinite(Date.parse(value));
const count = (value: unknown, max: number): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
const kind = (value: unknown): value is LocalOperationKind => LOCAL_OPERATION_KINDS.includes(value as LocalOperationKind);
const phases = ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'];
const actor = (value: Record<string, unknown>) => text(value.actor, 200) && (value.verifiedActor === undefined
  || isVerifiedActor(value.verifiedActor) && value.actor === principalActor(value.verifiedActor));
const control = (value: unknown) => value === undefined || object(value) && at(value.at) && actor(value) && text(value.rationale, 2000);

import { isPublicRdfOperationInput, isPublicDistributionOperationResult } from '../../../../packages/core/src/publicRdfDistribution.js';

/** Structural display guards only: server authorization and checked journal storage remain authoritative. */
export function isLocalOperationPreview(value: unknown): value is LocalOperationPreview {
  if (!object(value) || value.schemaVersion !== 'sodpub-local-operation-preview-1' || !operationUuid(value.jobId) || !kind(value.kind)
    || !at(value.observedAt) || ![value.revision, value.draftRevision, value.inventorySha256, value.implementation, value.profileLockSha256].every(sha)
    || !count(value.fileCount, 10000) || !count(value.sourceBytes, 512 * 1024 * 1024) || typeof value.ready !== 'boolean'
    || !Array.isArray(value.reasons) || value.reasons.length > 100 || !value.reasons.every(reason => text(reason, 2000))
    || !object(value.identityPolicy) || typeof value.identityPolicy.requireVerified !== 'boolean' || typeof value.identityPolicy.distinctReviewers !== 'boolean') return false;
  if (value.kind === 'archive-create' ? !object(value.archival) || !sha(value.archival.revision) : value.archival !== undefined) return false;
  if (value.kind === 'instance-rdf-export' ? !isLocalOperationRdfInput(value.rdf, value.jobId) : value.rdf !== undefined) return false;
  if (value.kind === 'composed-rdf-retain' ? !isLocalOperationCompositionInput(value.composition, value.jobId) : value.composition !== undefined) return false;
  if (value.publicRdf !== undefined && (value.kind !== 'distribution-upload' || !isPublicRdfOperationInput(value.publicRdf, value.jobId))) return false;
  return isPublicationOperation(value.kind)
    ? object(value.publication) && value.publication.target === localPublicationTarget(value.kind) && sha(value.publication.revision)
    : value.publication === undefined;
}

export function isLocalOperationObservation(value: unknown): value is LocalOperationObservation {
  if (!object(value) || !sha(value.revision) || !object(value.record)) return false;
  const record = value.record;
  if (record.schemaVersion !== 'sodpub-local-operation-1' || !operationUuid(record.operationId) || !operationUuid(record.jobId) || !kind(record.kind)
    || !phases.includes(String(record.phase)) || ![record.revision, record.implementation, record.requestSha256].every(sha)
    || !actor(record) || !text(record.rationale, 2000) || !(record.retryOf === null || operationUuid(record.retryOf)) || typeof record.uncertaintyAcknowledged !== 'boolean'
    || !at(record.createdAt) || !at(record.updatedAt) || (record.startedAt !== undefined && !at(record.startedAt)) || (record.finishedAt !== undefined && !at(record.finishedAt))
    || !Array.isArray(record.history) || record.history.length > LOCAL_OPERATION_LIMITS.history || !record.history.every(step => object(step) && at(step.at) && text(step.event, 100))
    || !isLocalOperationPreview(record.input) || record.input.jobId !== record.jobId || record.input.kind !== record.kind || record.input.revision !== record.revision
    || record.input.implementation !== record.implementation || record.input.ready !== true || record.input.reasons.length !== 0
    || ![record.cancellation, record.recoveryAcknowledgement, record.publicationInspection].every(control) || !isLocalOperationStopState(record)) return false;
  if (isPublicationOperation(record.kind) ? !['not-started', 'possible'].includes(String(record.remoteEffects)) : record.remoteEffects !== undefined) return false;
  if (record.error !== undefined && (!object(record.error) || !text(record.error.code, 200) || !['none', 'possible'].includes(String(record.error.effects)))) return false;
  if (record.phase === 'failed' && record.error === undefined) return false;
  const result = record.result;
  if (result !== undefined && (!object(result)
    || ['metadataConforms', 'packageValid'].some(key => result[key] !== undefined && typeof result[key] !== 'boolean')
    || ['checkedArtifacts', 'verifiedChecksums'].some(key => result[key] !== undefined && !count(result[key], Number.MAX_SAFE_INTEGER))
    || result.assessmentPath !== undefined && !text(result.assessmentPath, 2000))) return false;
  const publication = object(result) ? result.publication : undefined;
  const archive = object(result) ? result.archive : undefined;
  const rdf = object(result) ? result.rdf : undefined;
  const composition = object(result) ? result.composition : undefined;
  if (composition !== undefined && (record.kind !== 'composed-rdf-retain' || !record.input.composition || !isLocalOperationCompositionResult(composition, record.input.composition))) return false;
  if (rdf !== undefined && (!object(rdf) || record.kind !== 'instance-rdf-export' || rdf.revision !== record.input.rdf?.revision || rdf.turtleSha256 !== record.input.rdf?.turtleSha256
    || !sha(rdf.evidenceSha256) || !count(rdf.bytes, 16 * 1024 * 1024) || !count(rdf.triples, Number.MAX_SAFE_INTEGER)
    || typeof rdf.alreadyExported !== 'boolean' || typeof rdf.auditRecorded !== 'boolean')) return false;
  if (archive !== undefined && (!object(archive) || record.kind !== 'archive-create' || archive.releaseId !== record.operationId || archive.sourceRevision !== record.input.archival?.revision
    || !sha(archive.receiptSha256) || !sha(archive.archiveSha256) || !count(archive.archiveBytes, 512 * 1024 * 1024) || archive.archiveBytes === 0
    || !count(archive.fileCount, 10000) || archive.fileCount === 0 || typeof archive.reused !== 'boolean' || typeof archive.auditRecorded !== 'boolean')) return false;
  if (publication !== undefined && (!object(publication) || !isPublicationOperation(record.kind)
    || publication.target !== localPublicationTarget(record.kind) || publication.attemptId !== record.operationId
    || !(publication.remoteId === null || typeof publication.remoteId === 'string' && publication.remoteId.length <= 2000)
    || !(record.kind === 'ckan-publication' ? publication.outcome === 'completed' : ['accepted', 'rejected', 'uncertain'].includes(String(publication.outcome)))
    || publication.resourcesUploaded !== undefined && !count(publication.resourcesUploaded, 10000)
    || publication.httpStatus !== undefined && publication.httpStatus !== null && !(count(publication.httpStatus, 599) && publication.httpStatus >= 100))) return false;
  if (object(publication) && (record.kind === 'distribution-upload'
    ? !isPublicDistributionOperationResult(publication, record.input.publicRdf)
    : publication.publicVerification !== undefined || publication.publicCsvSha256 !== undefined || publication.publicCsvBytes !== undefined || publication.publicRdfSha256 !== undefined || publication.publicRdfBytes !== undefined)) return false;
  return record.phase !== 'succeeded' || object(result) && at(record.finishedAt)
    && (!isPublicationOperation(record.kind) || publication !== undefined && record.remoteEffects === 'possible')
    && (record.kind !== 'archive-create' || archive !== undefined) && (record.kind !== 'instance-rdf-export' || rdf !== undefined)
    && (record.kind !== 'composed-rdf-retain' || composition !== undefined);
}

export function isLocalOperationPage(value: unknown): value is LocalOperationPage {
  if (!object(value) || value.schemaVersion !== 'sodpub-local-operation-page-1' || !at(value.observedAt) || typeof value.accepting !== 'boolean' || typeof value.healthy !== 'boolean'
    || !count(value.retained, LOCAL_OPERATION_LIMITS.records) || !['queued', 'running', 'interrupted'].every(key => count(value[key], value.retained as number))
    || value.inspectionRequired !== undefined && !count(value.inspectionRequired, value.retained)
    || ['stopRequested', 'stoppedInspectionRequired'].some(key => value[key] !== undefined && !count(value[key], value.retained as number))
    || !Array.isArray(value.items) || value.items.length > 100 || !value.items.every(isLocalOperationObservation)
    || new Set(value.items.map(item => item.record.operationId)).size !== value.items.length
    || !Array.isArray(value.issues) || value.issues.length > 100 || !value.issues.every(issue => object(issue) && (issue.operationId === null || operationUuid(issue.operationId)) && text(issue.code, 200))
    || !object(value.limits) || !Object.entries(LOCAL_OPERATION_LIMITS).every(([key, bound]) => (value.limits as Record<string, unknown>)[key] === bound)) return false;
  if (value.dependencies !== undefined && (!Array.isArray(value.dependencies) || value.dependencies.length > LOCAL_OPERATION_LIMITS.records
    || !value.dependencies.every(entry => object(entry) && operationUuid(entry.operationId) && operationUuid(entry.jobId) && ['instance-rdf-export', 'composed-rdf-retain', 'distribution-upload'].includes(String(entry.kind)) && ['queued', 'running'].includes(String(entry.phase)))
    || new Set(value.dependencies.map(entry => entry.operationId)).size !== value.dependencies.length)) return false;
  const selection = value.selection;
  return selection === undefined || object(selection) && LOCAL_OPERATION_FILTERS.includes(selection.filter as typeof LOCAL_OPERATION_FILTERS[number])
    && count(selection.matching, value.retained) && typeof selection.hasMore === 'boolean'
    && (selection.hasMore ? operationUuid(selection.nextBefore) && value.items.at(-1)?.record.operationId === selection.nextBefore : selection.nextBefore === null);
}
