import {
  PUBLIC_DISTRIBUTION_OBSERVATION_VERSION as version, PUBLIC_DISTRIBUTION_OBSERVATION_LIMITS as limits,
  distributionHttpUrl, normalizeAdditionalDistributions, isPublicDistributionProof, isPublicDistributionObservation,
  publicDistributionObservationContent, workbenchDraftJson,
  type PublicDistributionObservation, type PublicDistributionProof
} from '@sodpub/core';
import { archiveDigest as hash, validArchiveId } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { readPublicationMetadataState } from './officialMetadataValidation.js';
import { publicDistributionConfiguration, publicDistributionTarget } from './publicDistributionStorage.js';
import { readManagedDistributionEvidenceUnlocked } from './publicDistribution.js';
import { observePublicArtifact } from './publicArtifactObservation.js';

const active = new Set<string>();
export class PublicDistributionObservationBusy extends Error {}
const configuration = () => {
  const { endpoint, bucket, region, forcePathStyle, prefix, publicBaseUrl } = publicDistributionConfiguration();
  return { endpoint, bucket, region, forcePathStyle, prefix, publicBaseUrl };
};
/** Caller holds only the source lock. This is the same historical proof used by portal gates. */
async function capture(jobDir: string, jobId: string, distributionId: string | null, signal: AbortSignal) {
  signal.throwIfAborted();
  const state = await readPublicationMetadataState(jobDir), settings = configuration();
  const additional = distributionId === null ? undefined
    : normalizeAdditionalDistributions(state.draft.additionalDistributions, state.draft.distributionUrl).find(entry => entry.id === distributionId);
  const declaredUrl = distributionId === null ? state.draft.distributionUrl : additional?.url;
  const declaration: PublicDistributionObservation['declaration'] = { id: distributionId,
    title: distributionId === null ? state.draft.title : additional?.title ?? '',
    url: distributionHttpUrl(declaredUrl) ? declaredUrl : null, format: distributionId === null ? 'CSV' : additional?.format ?? '' };
  const verified: { proof: PublicDistributionProof | null } = { proof: null };
  let status = await readManagedDistributionEvidenceUnlocked(jobDir, jobId, declaration.url, undefined, value => { verified.proof = value; });
  let proof = verified.proof;
  signal.throwIfAborted();
  // The old portal status contract stays unchanged; this new read requires complete receipt facts as well.
  if (proof !== null && (!isPublicDistributionProof(proof)
    || publicDistributionTarget(publicDistributionConfiguration(), jobId, proof.sha256, proof.filename)?.publicUrl !== declaration.url)) {
    proof = null; status = 'unavailable';
  }
  if (JSON.stringify(settings) !== JSON.stringify(configuration())) throw new Error('distribution-observation-configuration-changed');
  const historical = { status, proof }, selection = { distributionId };
  const context = { draftRevision: state.draftRevision,
    bindingRevision: hash(workbenchDraftJson({ jobId, selection, declaration, historical, draftRevision: state.draftRevision, settings })) };
  const reason: PublicDistributionObservation['reason'] = declaration.url === null ? 'url-required'
    : status === 'external' ? 'external-url-not-probed' : !proof ? 'historical-proof-required'
      : declaration.format !== (proof.kind === 'csv' ? 'CSV' : 'RDF_TURTLE') ? 'representation-format-mismatch' : null;
  return { selection, declaration, historical, context, reason };
}

/** One explicit observation. Never hold metadata locks during the remote GET or rewrite an upload receipt. */
export async function readPublicDistributionObservation(jobDir: string, jobId: string, distributionId: string | null, clientSignal: AbortSignal): Promise<PublicDistributionObservation> {
  if (!validArchiveId(jobId) || distributionId !== null && !validArchiveId(distributionId)) throw new Error('distribution-observation-selection-invalid');
  if (active.has(jobDir) || active.size >= limits.readers) throw new PublicDistributionObservationBusy('distribution-observation-busy');
  active.add(jobDir);
  const signal = AbortSignal.any([clientSignal, AbortSignal.timeout(limits.deadlineMs)]);
  try {
    const before = await withMetadataLock(jobDir, () => capture(jobDir, jobId, distributionId, signal));
    signal.throwIfAborted();
    let observation: PublicDistributionObservation['observation'] = null;
    let contextStatus: PublicDistributionObservation['contextStatus'] = 'not-assessed';
    const proof = before.historical.proof;
    if (before.reason === null && before.declaration.url && proof) {
      observation = await observePublicArtifact(before.declaration.url, proof, { signal, timeoutMs: limits.publicReadMs,
        maxBytes: (proof.kind === 'csv' ? 64 : 16) * 1024 * 1024, accept: proof.kind === 'csv' ? 'text/csv, */*;q=0.1' : 'text/turtle, */*;q=0.1' });
      signal.throwIfAborted();
      try {
        const after = await withMetadataLock(jobDir, () => capture(jobDir, jobId, distributionId, signal));
        contextStatus = after.context.bindingRevision === before.context.bindingRevision ? 'unchanged' : 'changed';
      } catch { contextStatus = 'unavailable'; }
    }
    signal.throwIfAborted();
    const value: PublicDistributionObservation = { schemaVersion: version, jobId, observedAt: new Date().toISOString(), revision: '',
      selection: before.selection, context: before.context, declaration: before.declaration, historical: before.historical,
      observation, contextStatus, reason: before.reason, scope: 'manual-managed-current-byte-observation-original-upload-unchanged-no-approval' };
    value.revision = hash(publicDistributionObservationContent(value));
    if (!isPublicDistributionObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new Error('distribution-observation-response-invalid');
    return value;
  } finally { active.delete(jobDir); }
}
