import { BUILD_COMPONENTS, type BuildComponent } from './buildIdentityProtocol.js';
import { isInstallationMaterializationRequest, type InstallationMaterializationRequest } from './installationMaterializationProtocol.js';
import { preservationHash, preservationText, preservationId, type PreservationProof } from './installationPreservationProtocol.js';
import { portalChangeId } from './portalTargets.js';
export const NATIVE_INSTALLATION_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 2 * 1024 * 1024, operationMs: 4 * 60 * 60 * 1000 } as const;
export const NATIVE_INSTALLATION_SCOPE = { sensitivity: 'private-unredacted', evidence: 'retained-originals-and-checked-child-receipts',
  project: 'explicit-selected-component-builds', configuration: 'original-bytes-at-explicit-mappings', apiData: 'existing-snapshot-restoration-if-present',
  sourceComparison: 'available-build-source-identities-only', compatibility: 'not-executed', externalState: 'original-gaps-retained',
  modulesInstalled: false, retainedCodeExecuted: false, servicesStarted: false, imagesLoaded: false, signature: 'none' } as const;
export type NativeInstallationRequest = Omit<InstallationMaterializationRequest, 'schemaVersion'> & {
  schemaVersion: 'sodpub-native-installation-request-1'; nodeRuntime: { directory: string; manifestSha256: string } };
export type NativeInstallationBinding = { sourceSha256: string; selectedComponents: BuildComponent[]; version: string;
  imageBuilds: Array<{ selectionId: string; component: BuildComponent; identitySha256: string; sourceSha256: string }>;
  withoutCapturedBuild: string[]; imageSourceComparison: 'matched-available-builds' | 'no-image-build-evidence';
  apiSnapshot: { snapshotId: string; manifestSha256: string; version: string } | null };
export type NativeInstallation = { schemaVersion: 'sodpub-native-installation-1'; assemblyId: string; startedAt: string; finishedAt: string;
  actor: string; rationale: string; request: PreservationProof; attempt: PreservationProof; derivedRequest: PreservationProof;
  installation: { directory: 'installation'; manifestSha256: string; materializationId: string };
  nodeCapsule: { directory: 'node-capsule'; manifestSha256: string; capsuleId: string };
  node: { directory: 'node'; receiptSha256: string; preparationId: string; treeSha256: string };
  binding: NativeInstallationBinding; scope: typeof NATIVE_INSTALLATION_SCOPE; state: 'prepared-not-started' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const proof = (v: unknown, maximum: number): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= maximum && preservationHash(v.sha256);
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
export function nativeMaterializationRequest(v: NativeInstallationRequest, directory = v.preservation.directory): InstallationMaterializationRequest {
  return { schemaVersion: 'sodpub-installation-materialization-request-1', preservation: { directory, manifestSha256: v.preservation.manifestSha256 },
    actor: v.actor, rationale: v.rationale, configurationTargets: v.configurationTargets, profileTargets: v.profileTargets };
}
export function isNativeInstallationRequest(v: unknown): v is NativeInstallationRequest {
  if (!object(v) || !exact(v, ['schemaVersion', 'preservation', 'nodeRuntime', 'actor', 'rationale', 'configurationTargets', 'profileTargets']) || v.schemaVersion !== 'sodpub-native-installation-request-1'
    || !object(v.nodeRuntime) || !exact(v.nodeRuntime, ['directory', 'manifestSha256']) || !preservationText(v.nodeRuntime.directory) || !preservationHash(v.nodeRuntime.manifestSha256)) return false;
  const { nodeRuntime: _runtime, ...original } = v;
  return isInstallationMaterializationRequest({ ...original, schemaVersion: 'sodpub-installation-materialization-request-1' });
}
export function isNativeInstallationBinding(v: unknown): v is NativeInstallationBinding {
  if (!object(v) || !exact(v, ['sourceSha256', 'selectedComponents', 'version', 'imageBuilds', 'withoutCapturedBuild', 'imageSourceComparison', 'apiSnapshot'])
    || !preservationHash(v.sourceSha256) || !preservationText(v.version, 40) || !Array.isArray(v.selectedComponents) || !v.selectedComponents.length || v.selectedComponents.length > 4
    || !v.selectedComponents.includes('api') || v.selectedComponents.some(c => !BUILD_COMPONENTS.includes(c)) || new Set(v.selectedComponents).size !== v.selectedComponents.length
    || !Array.isArray(v.imageBuilds) || v.imageBuilds.length > 128 || !Array.isArray(v.withoutCapturedBuild) || v.withoutCapturedBuild.length > 128
    || !v.withoutCapturedBuild.every(preservationId) || new Set(v.withoutCapturedBuild).size !== v.withoutCapturedBuild.length) return false;
  const sourceSha256 = v.sourceSha256, withoutCapturedBuild = v.withoutCapturedBuild;
  if (!v.imageBuilds.every(b => object(b) && exact(b, ['selectionId', 'component', 'identitySha256', 'sourceSha256']) && preservationId(b.selectionId)
    && BUILD_COMPONENTS.includes(b.component as BuildComponent) && preservationHash(b.identitySha256) && b.sourceSha256 === sourceSha256)
    || new Set(v.imageBuilds.map(b => b.selectionId)).size !== v.imageBuilds.length || v.imageBuilds.some(b => withoutCapturedBuild.includes(b.selectionId))
    || v.imageSourceComparison !== (v.imageBuilds.length ? 'matched-available-builds' : 'no-image-build-evidence')) return false;
  return v.apiSnapshot === null || object(v.apiSnapshot) && exact(v.apiSnapshot, ['snapshotId', 'manifestSha256', 'version']) && portalChangeId(v.apiSnapshot.snapshotId)
    && preservationHash(v.apiSnapshot.manifestSha256) && v.apiSnapshot.version === v.version;
}
export function isNativeInstallation(v: unknown): v is NativeInstallation {
  const scope = object(v) ? v.scope : null;
  return object(v) && exact(v, ['schemaVersion', 'assemblyId', 'startedAt', 'finishedAt', 'actor', 'rationale', 'request', 'attempt', 'derivedRequest', 'installation', 'nodeCapsule', 'node', 'binding', 'scope', 'state'])
    && v.schemaVersion === 'sodpub-native-installation-1' && portalChangeId(v.assemblyId) && date(v.startedAt) && date(v.finishedAt) && preservationText(v.actor, 200) && preservationText(v.rationale, 2000)
    && proof(v.request, NATIVE_INSTALLATION_LIMITS.requestBytes) && proof(v.attempt, NATIVE_INSTALLATION_LIMITS.metadataBytes) && proof(v.derivedRequest, NATIVE_INSTALLATION_LIMITS.requestBytes)
    && object(v.installation) && exact(v.installation, ['directory', 'manifestSha256', 'materializationId']) && v.installation.directory === 'installation' && preservationHash(v.installation.manifestSha256) && portalChangeId(v.installation.materializationId)
    && object(v.nodeCapsule) && exact(v.nodeCapsule, ['directory', 'manifestSha256', 'capsuleId']) && v.nodeCapsule.directory === 'node-capsule' && preservationHash(v.nodeCapsule.manifestSha256) && portalChangeId(v.nodeCapsule.capsuleId)
    && object(v.node) && exact(v.node, ['directory', 'receiptSha256', 'preparationId', 'treeSha256']) && v.node.directory === 'node' && [v.node.receiptSha256, v.node.treeSha256].every(preservationHash) && portalChangeId(v.node.preparationId)
    && isNativeInstallationBinding(v.binding) && object(scope) && exact(scope, Object.keys(NATIVE_INSTALLATION_SCOPE)) && Object.entries(NATIVE_INSTALLATION_SCOPE).every(([k, expected]) => scope[k] === expected)
    && v.state === 'prepared-not-started';
}
