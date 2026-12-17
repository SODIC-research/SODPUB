import { DATASET_VERSION_LINK_LIMITS as limits, isDatasetVersionLinksState, verifyDatasetVersionHistory, datasetVersionChain } from './datasetVersionLinks.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { readCheckpointBytes, checkpointFileProof, checkpointDigest as hash } from './pipeline/checkpointFiles.js';
import { captureReplaySoftware } from './reviewedReplay.js';

/** A retained declaration prefix is not independent evidence of original data or portal state. */
export async function inspectDatasetVersionHistory(file: string, expectedSha256: string, signal = AbortSignal.timeout(120000)) {
  if (!preservationHash(expectedSha256)) throw new Error('dataset-version-external-sha256-required');
  const software = await captureReplaySoftware(() => signal.throwIfAborted());
  const bytes = await readCheckpointBytes(file, limits.historyBytes);
  if (hash(bytes) !== expectedSha256) throw new Error('dataset-version-history-file-mismatch');
  const state: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isDatasetVersionLinksState(state)) throw new Error('dataset-version-history-invalid');
  const revision = await verifyDatasetVersionHistory(state, async content => hash(content), () => signal.throwIfAborted());
  const last = state.records.at(-1), chain = last ? datasetVersionChain(last.source, last) : [];
  const original = await checkpointFileProof(file, limits.historyBytes), after = await captureReplaySoftware(() => signal.throwIfAborted());
  if (original.bytes !== bytes.length || original.sha256 !== expectedSha256 || after.identitySha256 !== software.identitySha256) throw new Error('dataset-version-input-or-software-changed');
  signal.throwIfAborted();
  return { schemaVersion: 'sodpub-dataset-version-history-inspection-1', observedAt: new Date().toISOString(), status: 'checked-declaration-prefix',
    jobId: state.jobId, revision, declarations: state.records.length, input: { bytes: bytes.length, sha256: expectedSha256 },
    currentDeclaredChain: chain.map(n => ({ jobId: n.source.jobId, versionLabel: n.versionLabel, original: n.source.csv, delimiter: n.source.delimiter,
      descriptorRevision: n.source.descriptorRevision, requestSha256: n.requestSha256 })),
    software: { identitySha256: software.identitySha256, runtime: software.runtime, files: software.files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })) },
    scope: { authenticity: 'not-established', originalFiles: 'not-read', completeAncestorHistories: 'separate-inputs-not-independently-inspected',
      currentApiContext: 'not-assessed', currentGlobalLatestVersion: 'not-established', portalRecords: 'not-assessed', approvals: 'not-granted',
      codeExecution: 'current-trusted-tool-only', mutation: 'none' } };
}
