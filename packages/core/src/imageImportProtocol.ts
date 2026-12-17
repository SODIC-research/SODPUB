import { deploymentHash, deploymentText, isDeploymentEngine, isDeploymentImage, type DeploymentEngine, type DeploymentImage } from './deploymentObservationProtocol.js';
import { deploymentImageContext, deploymentImageId } from './deploymentImageProtocol.js';
import { isInstallationPreservationGaps, type InstallationPreservation, type PreservationProof } from './installationPreservationProtocol.js';

export const IMAGE_IMPORT_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 8 * 1024 * 1024, images: 16, imageRows: 16384,
  listingBytes: 2 * 1024 * 1024, logBytes: 65536, streamBytes: 9 * 1024 ** 3, commandMs: 300000, operationMs: 3600000 } as const;
export type UntaggedImageStream = { schemaVersion: 'sodpub-untagged-docker-stream-1'; imageId: string; sourceArchiveSha256: string;
  sourceFormat: 'docker-archive' | 'oci-archive'; bytes: number; sha256: string; layers: number; tags: 'none' };
export type ImageImportRequest = { schemaVersion: 'sodpub-image-import-request-1'; installation: { directory: string; manifestSha256: string };
  dockerContext: string; expectedEngineId: string; actor: string; rationale: string };
export type ImageImportPlan = { schemaVersion: 'sodpub-image-import-attempt-1'; operationId: string; startedAt: string; version: string;
  collector: { node: string; platform: string; arch: string; executionMode: 'typescript-source' | 'compiled-js' };
  request: PreservationProof; installation: { manifestSha256: string; materializationId: string; installationId: string };
  dockerContext: string; expectedEngineId: string; actor: string; rationale: string; images: Array<{ image: DeploymentImage; file: string; sha256: string }>;
  gaps: InstallationPreservation['gaps'];
  scope: { input: 'pinned-pre-start-installation'; images: 'available-recorded-identities-only'; tags: 'not-imported'; exclusiveImageWriter: true; targetProcessesStopped: true; servicesStarted: false; signature: 'none' } };
export type ImageImportRow = { index: number; imageId: string; state: 'already-present' | 'loaded-confirmed' | 'effect-unconfirmed' | 'not-attempted';
  before: DeploymentImage | null; after: DeploymentImage | null; stream: UntaggedImageStream | null; loadStarted: boolean; cliCompleted: boolean; error: 'unavailable' | 'interrupted' | null };
export type ImageImportResult = { schemaVersion: 'sodpub-image-import-result-1'; operationId: string; finishedAt: string; attempt: PreservationProof;
  state: 'complete' | 'incomplete'; engineBefore: DeploymentEngine | null; engineAfter: DeploymentEngine | null; rows: ImageImportRow[];
  events: Array<{ file: string; proof: PreservationProof }>;
  error: 'unavailable' | 'interrupted' | null; tags: 'not-imported'; servicesStarted: false };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(key => keys.includes(key));
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => deploymentText(v, 40) && Number.isFinite(Date.parse(v));
const integer = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const proof = (v: unknown): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, IMAGE_IMPORT_LIMITS.metadataBytes) && deploymentHash(v.sha256);
export const immutableImportedImageMatches = (actual: DeploymentImage, expected: DeploymentImage) => actual.id === expected.id && actual.os === expected.os
  && actual.architecture === expected.architecture && actual.variant === expected.variant && JSON.stringify(actual.layers) === JSON.stringify(expected.layers);
export function isUntaggedImageStream(v: unknown): v is UntaggedImageStream {
  return object(v) && exact(v, ['schemaVersion', 'imageId', 'sourceArchiveSha256', 'sourceFormat', 'bytes', 'sha256', 'layers', 'tags']) && v.schemaVersion === 'sodpub-untagged-docker-stream-1'
    && deploymentImageId(v.imageId) && deploymentHash(v.sourceArchiveSha256) && (v.sourceFormat === 'docker-archive' || v.sourceFormat === 'oci-archive')
    && integer(v.bytes, IMAGE_IMPORT_LIMITS.streamBytes) && Number(v.bytes) >= 1024 && Number(v.bytes) % 512 === 0 && deploymentHash(v.sha256) && integer(v.layers, 512) && v.tags === 'none';
}
export function isImageImportRequest(v: unknown): v is ImageImportRequest {
  return object(v) && exact(v, ['schemaVersion', 'installation', 'dockerContext', 'expectedEngineId', 'actor', 'rationale']) && v.schemaVersion === 'sodpub-image-import-request-1'
    && object(v.installation) && exact(v.installation, ['directory', 'manifestSha256']) && deploymentText(v.installation.directory, 4096) && deploymentHash(v.installation.manifestSha256)
    && deploymentImageContext(v.dockerContext) && deploymentText(v.expectedEngineId, 128) && deploymentText(v.actor, 200) && v.actor.trim() === v.actor
    && deploymentText(v.rationale, 2000) && v.rationale.trim() === v.rationale;
}
export function isImageImportPlan(v: unknown): v is ImageImportPlan {
  return object(v) && exact(v, ['schemaVersion', 'operationId', 'startedAt', 'version', 'collector', 'request', 'installation', 'dockerContext', 'expectedEngineId', 'actor', 'rationale', 'images', 'gaps', 'scope'])
    && v.schemaVersion === 'sodpub-image-import-attempt-1' && uuid(v.operationId) && date(v.startedAt) && deploymentText(v.version, 40) && proof(v.request)
    && object(v.collector) && exact(v.collector, ['node', 'platform', 'arch', 'executionMode']) && deploymentText(v.collector.node, 40) && deploymentText(v.collector.platform, 40) && deploymentText(v.collector.arch, 40)
    && (v.collector.executionMode === 'typescript-source' || v.collector.executionMode === 'compiled-js')
    && object(v.installation) && exact(v.installation, ['manifestSha256', 'materializationId', 'installationId']) && deploymentHash(v.installation.manifestSha256) && uuid(v.installation.materializationId) && deploymentText(v.installation.installationId, 80)
    && deploymentImageContext(v.dockerContext) && deploymentText(v.expectedEngineId, 128) && deploymentText(v.actor, 200) && deploymentText(v.rationale, 2000)
    && Array.isArray(v.images) && v.images.length <= IMAGE_IMPORT_LIMITS.images && v.images.every(row => object(row) && exact(row, ['image', 'file', 'sha256']) && isDeploymentImage(row.image)
      && row.file === 'preserved/images/' + row.image.id.slice(7) + '.tar' && deploymentHash(row.sha256)) && new Set(v.images.map(row => row.image.id)).size === v.images.length
    && isInstallationPreservationGaps(v.gaps) && object(v.scope) && exact(v.scope, ['input', 'images', 'tags', 'exclusiveImageWriter', 'targetProcessesStopped', 'servicesStarted', 'signature']) && v.scope.input === 'pinned-pre-start-installation' && v.scope.images === 'available-recorded-identities-only'
    && v.scope.tags === 'not-imported' && v.scope.exclusiveImageWriter === true && v.scope.targetProcessesStopped === true && v.scope.servicesStarted === false && v.scope.signature === 'none';
}
export function isImageImportResult(v: unknown, plan: ImageImportPlan): v is ImageImportResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'operationId', 'finishedAt', 'attempt', 'state', 'engineBefore', 'engineAfter', 'rows', 'events', 'error', 'tags', 'servicesStarted'])
    || v.schemaVersion !== 'sodpub-image-import-result-1' || v.operationId !== plan.operationId || !date(v.finishedAt) || !proof(v.attempt) || (v.state !== 'complete' && v.state !== 'incomplete')
    || !(v.engineBefore === null || isDeploymentEngine(v.engineBefore)) || !(v.engineAfter === null || isDeploymentEngine(v.engineAfter)) || (v.error !== null && v.error !== 'unavailable' && v.error !== 'interrupted')
    || v.tags !== 'not-imported' || v.servicesStarted !== false || !Array.isArray(v.rows) || v.rows.length !== plan.images.length
    || !Array.isArray(v.events) || v.events.length > plan.images.length * 2 || !v.events.every(event => object(event) && exact(event, ['file', 'proof']) && typeof event.file === 'string'
      && /^steps\/(?:0[0-9]|1[0-5])-(?:start|end)\.json$/.test(event.file) && Number(event.file.slice(6, 8)) < plan.images.length && proof(event.proof))
    || new Set(v.events.map(event => (event as { file: string }).file)).size !== v.events.length) return false;
  for (let i = 0; i < v.rows.length; i++) {
    const row = v.rows[i], expected = plan.images[i];
    if (!object(row) || !exact(row, ['index', 'imageId', 'state', 'before', 'after', 'stream', 'loadStarted', 'cliCompleted', 'error']) || row.index !== i || row.imageId !== expected.image.id
      || !(row.before === null || isDeploymentImage(row.before)) || !(row.after === null || isDeploymentImage(row.after)) || !(row.stream === null || isUntaggedImageStream(row.stream))
      || typeof row.loadStarted !== 'boolean' || typeof row.cliCompleted !== 'boolean' || (row.error !== null && row.error !== 'unavailable' && row.error !== 'interrupted')) return false;
    if (row.state === 'already-present') { if (row.loadStarted || row.cliCompleted || row.stream !== null || row.error !== null || row.before === null || row.after === null || !immutableImportedImageMatches(row.before, expected.image) || !immutableImportedImageMatches(row.after, expected.image)) return false; }
    else if (row.state === 'loaded-confirmed') { if (!row.loadStarted || !row.cliCompleted || row.error !== null || row.stream === null || row.after === null || !immutableImportedImageMatches(row.after, expected.image)) return false; }
    else if (row.state === 'effect-unconfirmed') { if (!row.loadStarted || row.error === null) return false; }
    else if (row.state === 'not-attempted') { if (row.loadStarted || row.cliCompleted || row.stream !== null) return false; }
    else return false;
    if (row.stream !== null && (row.stream.imageId !== expected.image.id || row.stream.sourceArchiveSha256 !== expected.sha256 || row.stream.layers !== expected.image.layers.length)) return false;
  }
  return v.state !== 'complete' || v.error === null && v.engineBefore !== null && v.engineAfter !== null && v.engineBefore.id === plan.expectedEngineId
    && JSON.stringify(v.engineBefore) === JSON.stringify(v.engineAfter) && v.rows.every(row => row.state === 'already-present' || row.state === 'loaded-confirmed');
}
