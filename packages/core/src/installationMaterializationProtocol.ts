import { isPreservationPath, isInstallationPreservationGaps, preservationHash, preservationText, preservationId, type PreservationProof, type PreservationFile,
  isInstallationCapacity, type InstallationCapacity, type PreservationInventory, type InstallationPreservation } from './installationPreservationProtocol.js';
import { apiDataSnapshotLimits } from './apiDataSnapshots.js';

export const INSTALLATION_MATERIALIZATION_LIMITS = { files: 26000, directories: 14000, path: 768, depth: 48,
  fileBytes: 8 * 1024 ** 3, bytes: 72 * 1024 ** 3, metadataBytes: 32 * 1024 ** 2, requestBytes: 256 * 1024 } as const;
export type InstallationMaterializationRequest = { schemaVersion: 'sodpub-installation-materialization-request-1';
  preservation: { directory: string; manifestSha256: string }; actor: string; rationale: string;
  configurationTargets: Array<{ id: string; path: string }>; profileTargets: Array<{ id: string; directory: string }> };
export type MaterializedApiData = { directory: 'api-data'; restorationId: string; snapshotId: string; manifestSha256: string; receiptSha256: string; files: number; bytes: number };
export const INSTALLATION_MATERIALIZATION_SCOPE = { sensitivity: 'private-unredacted', preservation: 'original-bundle-copied',
  runtimeInputs: 'selected-original-configuration-and-profiles', apiData: 'new-directory-from-retained-snapshot-if-present',
  imagesLoaded: false, servicesStarted: false, externalRestored: false, mounts: 'operator-declarations-only', readiness: 'not-established', signature: 'none' } as const;
export type InstallationMaterializationLegacy = { schemaVersion: 'sodpub-installation-materialization-1'; materializationId: string; startedAt: string; finishedAt: string; version: string;
  collector: { node: string; platform: string; arch: string; executionMode: 'typescript-source' | 'compiled-js' }; request: PreservationProof; attempt: PreservationProof;
  preservation: { file: 'preserved/preservation.json'; manifestSha256: string; preservationId: string; installationId: string };
  configuration: Array<{ id: string; path: string; proof: PreservationProof }>;
  profiles: Array<{ id: string; directory: string; lockFile: string; lock: PreservationProof; files: PreservationFile[] }>;
  images: Array<{ imageId: string; file: string; sha256: string }>; apiData: MaterializedApiData | null;
  mountMappings: Array<{ selectionId: string; destination: string; kind: string; id: string | null; materializedPath: string | null }>;
  gaps: InstallationPreservation['gaps']; inventory: PreservationInventory; scope: typeof INSTALLATION_MATERIALIZATION_SCOPE };
export type InstallationMaterialization = InstallationMaterializationLegacy
  | (Omit<InstallationMaterializationLegacy, 'schemaVersion'> & { schemaVersion: 'sodpub-installation-materialization-2'; capacity: 'research' });
export const INSTALLATION_MATERIALIZATION_CAPACITIES = { standard: INSTALLATION_MATERIALIZATION_LIMITS,
  research: { ...INSTALLATION_MATERIALIZATION_LIMITS, files: 320000, directories: 131072, bytes: 128 * 1024 ** 3, metadataBytes: 256 * 1024 ** 2 } } as const;
export const installationMaterializationLimits = (capacity: InstallationCapacity) => INSTALLATION_MATERIALIZATION_CAPACITIES[capacity];
export const installationMaterializationCapacity = (value: InstallationMaterialization): InstallationCapacity =>
  'capacity' in value ? value.capacity : 'standard';
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(key => keys.includes(key));
const integer = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const proof = (v: unknown, maximum = INSTALLATION_MATERIALIZATION_LIMITS.fileBytes): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, maximum) && preservationHash(v.sha256);
const reserved = ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json'];
export function isMaterializationTarget(v: unknown, prefix: 'configuration' | 'profiles'): v is string {
  return isPreservationPath(v) && v.length <= 256 && v.startsWith(prefix + '/') && !v.split('/').some(part => reserved.includes(part.toLowerCase()));
}
const unique = (values: readonly { id: string }[]) => new Set(values.map(v => v.id)).size === values.length;
function targetCollisions(values: string[]) {
  const folded = values.map(v => v.toLowerCase()), all = new Set(folded);
  if (all.size !== folded.length) return true;
  return folded.some(value => { let parent = value; while (parent.includes('/')) { parent = parent.slice(0, parent.lastIndexOf('/')); if (all.has(parent)) return true; } return false; });
}
export function isInstallationMaterializationRequest(v: unknown): v is InstallationMaterializationRequest {
  return object(v) && exact(v, ['schemaVersion', 'preservation', 'actor', 'rationale', 'configurationTargets', 'profileTargets']) && v.schemaVersion === 'sodpub-installation-materialization-request-1'
    && object(v.preservation) && exact(v.preservation, ['directory', 'manifestSha256']) && preservationText(v.preservation.directory) && preservationHash(v.preservation.manifestSha256)
    && preservationText(v.actor, 200) && v.actor.trim() === v.actor && preservationText(v.rationale, 2000) && v.rationale.trim() === v.rationale
    && Array.isArray(v.configurationTargets) && v.configurationTargets.length <= 32 && v.configurationTargets.every(t => object(t) && exact(t, ['id', 'path']) && preservationId(t.id) && isMaterializationTarget(t.path, 'configuration'))
    && unique(v.configurationTargets as { id: string }[]) && !targetCollisions(v.configurationTargets.map(t => (t as { path: string }).path))
    && Array.isArray(v.profileTargets) && v.profileTargets.length <= 8 && v.profileTargets.every(t => object(t) && exact(t, ['id', 'directory']) && preservationId(t.id) && isMaterializationTarget(t.directory, 'profiles'))
    && unique(v.profileTargets as { id: string }[]) && !targetCollisions(v.profileTargets.map(t => (t as { directory: string }).directory));
}
export function isMaterializationInventory(v: unknown, capacity:InstallationCapacity='standard'): v is PreservationInventory {
  if(!isInstallationCapacity(capacity))return false;
  const limits=installationMaterializationLimits(capacity);
  if (!object(v) || !exact(v, ['directories', 'files', 'bytes', 'sha256']) || !Array.isArray(v.directories) || v.directories.length > limits.directories || !v.directories.every(isPreservationPath)
    || !Array.isArray(v.files) || v.files.length > limits.files || !v.files.every(f => object(f) && exact(f, ['path', 'bytes', 'sha256']) && isPreservationPath(f.path) && integer(f.bytes, limits.fileBytes) && preservationHash(f.sha256))
    || !integer(v.bytes, limits.bytes) || !preservationHash(v.sha256)) return false;
  const files = v.files as PreservationFile[], paths = [...v.directories, ...files.map(f => f.path)], directories = new Set(v.directories);
  return new Set(paths.map(p => p.toLowerCase())).size === paths.length && files.reduce((total, f) => total + f.bytes, 0) === v.bytes
    && JSON.stringify(v.directories) === JSON.stringify([...v.directories].sort()) && JSON.stringify(files.map(f => f.path)) === JSON.stringify(files.map(f => f.path).sort())
    && paths.every(p => !p.includes('/') || directories.has(p.slice(0, p.lastIndexOf('/'))));
}
export function isInstallationMaterialization(v: unknown): v is InstallationMaterialization {
  const research=object(v)&&v.schemaVersion==='sodpub-installation-materialization-2'&&v.capacity==='research';
  const limits=installationMaterializationLimits(research?'research':'standard'),dataLimits=apiDataSnapshotLimits(research?'research':'standard');
  if (!object(v) || !exact(v, ['schemaVersion', 'materializationId', 'startedAt', 'finishedAt', 'version', 'collector', 'request', 'attempt', 'preservation', 'configuration', 'profiles', 'images', 'apiData', 'mountMappings', 'gaps', 'inventory', 'scope', ...(research?['capacity']:[])])
    || (v.schemaVersion !== 'sodpub-installation-materialization-1'&&!research) || !uuid(v.materializationId) || !date(v.startedAt) || !date(v.finishedAt) || !preservationText(v.version, 40)
    || !object(v.collector) || !exact(v.collector, ['node', 'platform', 'arch', 'executionMode']) || !preservationText(v.collector.node, 40) || !preservationText(v.collector.platform, 40) || !preservationText(v.collector.arch, 40)
    || (v.collector.executionMode !== 'typescript-source' && v.collector.executionMode !== 'compiled-js') || !proof(v.request, limits.requestBytes) || !proof(v.attempt, limits.metadataBytes)
    || !object(v.preservation) || !exact(v.preservation, ['file', 'manifestSha256', 'preservationId', 'installationId']) || v.preservation.file !== 'preserved/preservation.json' || !preservationHash(v.preservation.manifestSha256) || !uuid(v.preservation.preservationId) || !preservationText(v.preservation.installationId, 80)
    || !Array.isArray(v.configuration) || v.configuration.length > 32 || !v.configuration.every(c => object(c) && exact(c, ['id', 'path', 'proof']) && preservationId(c.id) && isMaterializationTarget(c.path, 'configuration') && proof(c.proof, 4 * 1024 ** 2)) || !unique(v.configuration)
    || !Array.isArray(v.profiles) || v.profiles.length > 8 || !v.profiles.every(p => object(p) && exact(p, ['id', 'directory', 'lockFile', 'lock', 'files']) && preservationId(p.id) && isMaterializationTarget(p.directory, 'profiles')
      && p.lockFile === 'evidence/profile-locks/' + p.id + '.json' && proof(p.lock, 8 * 1024 ** 2) && Array.isArray(p.files) && p.files.length <= 64
      && p.files.every(f => object(f) && exact(f, ['path', 'bytes', 'sha256']) && isPreservationPath(f.path) && integer(f.bytes, 32 * 1024 ** 2) && preservationHash(f.sha256))) || !unique(v.profiles)
    || !Array.isArray(v.images) || v.images.length > 16 || !v.images.every(i => object(i) && exact(i, ['imageId', 'file', 'sha256']) && typeof i.imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(i.imageId)
      && i.file === 'preserved/images/' + i.imageId.slice(7) + '.tar' && preservationHash(i.sha256))
    || !(v.apiData === null || object(v.apiData) && exact(v.apiData, ['directory', 'restorationId', 'snapshotId', 'manifestSha256', 'receiptSha256', 'files', 'bytes']) && v.apiData.directory === 'api-data' && uuid(v.apiData.restorationId) && uuid(v.apiData.snapshotId)
      && preservationHash(v.apiData.manifestSha256) && preservationHash(v.apiData.receiptSha256) && integer(v.apiData.files, dataLimits.files) && integer(v.apiData.bytes, dataLimits.bytes))
    || !Array.isArray(v.mountMappings) || v.mountMappings.length > 2048 || !v.mountMappings.every(m => object(m) && exact(m, ['selectionId', 'destination', 'kind', 'id', 'materializedPath']) && preservationId(m.selectionId) && preservationText(m.destination)
      && typeof m.kind === 'string' && ['api-data-snapshot', 'profile-snapshot', 'configuration-file', 'supplementary-file', 'uncovered'].includes(m.kind) && (m.id === null || preservationId(m.id)) && (m.materializedPath === null || isPreservationPath(m.materializedPath)))
    || !isInstallationPreservationGaps(v.gaps) || !isMaterializationInventory(v.inventory,research?'research':'standard') || !object(v.scope) || !exact(v.scope, Object.keys(INSTALLATION_MATERIALIZATION_SCOPE)) || Object.entries(INSTALLATION_MATERIALIZATION_SCOPE).some(([key, value]) => (v.scope as Record<string, unknown>)[key] !== value)) return false;
  return true;
}
