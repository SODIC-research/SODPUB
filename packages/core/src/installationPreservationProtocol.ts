import { isDeploymentImage, type DeploymentImage, type DeploymentObservation } from './deploymentObservationProtocol.js';
import { isDeploymentImageArchive, type DeploymentImageArchive } from './deploymentImageProtocol.js';
import { apiDataSnapshotLimits } from './apiDataSnapshots.js';

export const INSTALLATION_PRESERVATION_LIMITS = { files: 14000, directories: 8192, path: 768, depth: 48,
  fileBytes: 8 * 1024 ** 3, bytes: 64 * 1024 ** 3, metadataBytes: 8 * 1024 ** 2,
  requestBytes: 256 * 1024, configurationBytes: 4 * 1024 ** 2, profileBytes: 32 * 1024 ** 2, profiles: 8, supplementary: 16 } as const;
export const INSTALLATION_PRESERVATION_CAPACITIES = { standard: INSTALLATION_PRESERVATION_LIMITS,
  research: { ...INSTALLATION_PRESERVATION_LIMITS, files: 160000, directories: 65536, metadataBytes: 128 * 1024 ** 2 } } as const;
export type InstallationCapacity = keyof typeof INSTALLATION_PRESERVATION_CAPACITIES;
export const isInstallationCapacity = (v: unknown): v is InstallationCapacity => v === 'standard' || v === 'research';
export const installationPreservationLimits = (capacity: InstallationCapacity) => INSTALLATION_PRESERVATION_CAPACITIES[capacity];
export type PreservationProof = { bytes: number; sha256: string };
export type PreservationFile = PreservationProof & { path: string };
export type PreservationInventory = { directories: string[]; files: PreservationFile[]; bytes: number; sha256: string };
export type PreservationImageInput = { imageId: string; source: { kind: 'docker-save' } | { kind: 'archive'; file: string; sha256: string } };
export type PreservationMountReference = { selectionId: string; destination: string;
  retained: { kind: 'api-data-snapshot' | 'profile-snapshot' | 'configuration-file' | 'supplementary-file' | 'uncovered'; id: string | null }; note: string };
export type PreservationExternalDependency = { id: string; disposition: 'opaque-backup' | 'not-preserved' | 'not-required'; artifactId: string | null; note: string };
export type InstallationPreservationRequestLegacy = { schemaVersion: 'sodpub-installation-preservation-request-1';
  deployment: { manifest: string; sha256: string }; images: PreservationImageInput[];
  configurationFiles: Array<{ id: string; file: string; sha256: string }>;
  profileSnapshots: Array<{ id: string; directory: string; lockFile: string; lockSha256: string }>;
  apiDataSnapshot: { directory: string; manifestSha256: string } | null;
  supplementaryFiles: Array<{ id: string; file: string; sha256: string; purpose: 'source' | 'external-service-backup' | 'other' }>;
  mountReferences: PreservationMountReference[]; externalDependencies: PreservationExternalDependency[] };
export type InstallationPreservationRequest = InstallationPreservationRequestLegacy
  | (Omit<InstallationPreservationRequestLegacy, 'schemaVersion'> & { schemaVersion: 'sodpub-installation-preservation-request-2'; capacity: 'research' });
export type InstallationPreservationLegacy = { schemaVersion: 'sodpub-installation-preservation-1'; preservationId: string; startedAt: string; finishedAt: string; version: string;
  collector: { node: string; platform: string; arch: string; executionMode: 'typescript-source' | 'compiled-js' };
  request: PreservationProof; attempt: PreservationProof;
  deployment: { file: 'deployment/capture.json'; sha256: string; captureId: string; installationId: string; state: DeploymentObservation['state'] };
  images: Array<{ file: string; image: DeploymentImage; archive: DeploymentImageArchive }>;
  configurationFiles: Array<{ id: string; file: string; proof: PreservationProof; observationBinding: 'matched' | 'unconfirmed' }>;
  profiles: Array<{ id: string; lockFile: string; lock: PreservationProof; files: PreservationFile[] }>;
  apiDataSnapshot: { directory: 'api-data'; manifestSha256: string; snapshotId: string; version: string; files: number; bytes: number } | null;
  supplementaryFiles: Array<{ id: string; file: string; proof: PreservationProof; purpose: 'source' | 'external-service-backup' | 'other' }>;
  mountReferences: PreservationMountReference[]; externalDependencies: PreservationExternalDependency[];
  gaps: { observationIncomplete: boolean; unavailableImageSelections: string[]; unconfirmedConfigurationIds: string[];
    unreferencedMounts: Array<{ selectionId: string; destination: string }>; externalNotPreserved: string[] };
  inventory: PreservationInventory; scope: typeof INSTALLATION_PRESERVATION_SCOPE };
export type InstallationPreservation = InstallationPreservationLegacy
  | (Omit<InstallationPreservationLegacy, 'schemaVersion'> & { schemaVersion: 'sodpub-installation-preservation-2'; capacity: 'research' });
export const installationPreservationCapacity = (value: InstallationPreservation | InstallationPreservationRequest): InstallationCapacity =>
  'capacity' in value ? value.capacity : 'standard';
export const INSTALLATION_PRESERVATION_SCOPE = { sensitivity: 'private-unredacted', imageArchives: 'checked-bytes-and-image-config',
  configuration: 'selected-original-files', mounts: 'operator-declared-references', externalDependencies: 'operator-selected-only',
  apiData: 'retained-snapshot-only', restoration: 'not-performed', imagesLoaded: false, servicesStarted: false,
  supplementary: 'opaque-files-with-byte-proofs', signature: 'none' } as const;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(key => keys.includes(key));
export const preservationHash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
export const preservationText = (v: unknown, maximum = 4096, empty = false): v is string => typeof v === 'string' && (empty || v.length > 0) && v.length <= maximum && !/[\x00-\x1f\x7f]/.test(v);
export const preservationId = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(v);
const integer = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
export function isPreservationPath(v: unknown): v is string {
  if (!preservationText(v, INSTALLATION_PRESERVATION_LIMITS.path) || v.includes('\\')) return false;
  const parts = v.split('/'); return parts.length <= INSTALLATION_PRESERVATION_LIMITS.depth && parts.every(part => part.length > 0 && part !== '.' && part !== '..'
    && !/[<>:"|?*]/.test(part) && !/[. ]$/.test(part) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part) && new TextEncoder().encode(part).length <= 255);
}
function proof(v: unknown, maximum = INSTALLATION_PRESERVATION_LIMITS.fileBytes): v is PreservationProof {
  return object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, maximum) && preservationHash(v.sha256);
}
function file(v: unknown): v is PreservationFile { return object(v) && exact(v, ['path', 'bytes', 'sha256']) && isPreservationPath(v.path) && integer(v.bytes, INSTALLATION_PRESERVATION_LIMITS.fileBytes) && preservationHash(v.sha256); }
function mount(v: unknown): v is PreservationMountReference {
  return object(v) && exact(v, ['selectionId', 'destination', 'retained', 'note']) && preservationId(v.selectionId) && preservationText(v.destination)
    && preservationText(v.note, 1000, true) && object(v.retained) && exact(v.retained, ['kind', 'id'])
    && (v.retained.kind === 'uncovered' ? v.retained.id === null : typeof v.retained.kind === 'string'
      && ['api-data-snapshot', 'profile-snapshot', 'configuration-file', 'supplementary-file'].includes(v.retained.kind) && preservationId(v.retained.id));
}
function dependency(v: unknown): v is PreservationExternalDependency {
  return object(v) && exact(v, ['id', 'disposition', 'artifactId', 'note']) && preservationId(v.id) && preservationText(v.note, 1000, true)
    && (v.disposition === 'opaque-backup' ? preservationId(v.artifactId) : (v.disposition === 'not-preserved' || v.disposition === 'not-required') && v.artifactId === null);
}
const purpose = (v: unknown) => v === 'source' || v === 'external-service-backup' || v === 'other';
const uniqueIds = (values: readonly { id: string }[]) => new Set(values.map(value => value.id)).size === values.length;
function references(v: Record<string, unknown>) {
  return Array.isArray(v.mountReferences) && v.mountReferences.length <= 2048 && v.mountReferences.every(mount)
    && new Set(v.mountReferences.map(m => m.selectionId + '\0' + m.destination)).size === v.mountReferences.length
    && Array.isArray(v.externalDependencies) && v.externalDependencies.length <= 128 && v.externalDependencies.every(dependency) && uniqueIds(v.externalDependencies);
}
export function isInstallationPreservationRequest(v: unknown): v is InstallationPreservationRequest {
  const research=object(v)&&v.schemaVersion==='sodpub-installation-preservation-request-2'&&v.capacity==='research';
  const limits=installationPreservationLimits(research?'research':'standard');
  return object(v) && exact(v, ['schemaVersion', 'deployment', 'images', 'configurationFiles', 'profileSnapshots', 'apiDataSnapshot', 'supplementaryFiles', 'mountReferences', 'externalDependencies', ...(research?['capacity']:[])])
    && (v.schemaVersion === 'sodpub-installation-preservation-request-1'||research) && object(v.deployment) && exact(v.deployment, ['manifest', 'sha256']) && preservationText(v.deployment.manifest) && preservationHash(v.deployment.sha256)
    && Array.isArray(v.images) && v.images.length <= 16 && v.images.every(image => object(image) && exact(image, ['imageId', 'source']) && typeof image.imageId === 'string' && /^sha256:[a-f0-9]{64}$/.test(image.imageId)
      && object(image.source) && (image.source.kind === 'docker-save' ? exact(image.source, ['kind']) : image.source.kind === 'archive' && exact(image.source, ['kind', 'file', 'sha256']) && preservationText(image.source.file) && preservationHash(image.source.sha256)))
    && new Set(v.images.map(image => (image as { imageId: string }).imageId)).size === v.images.length
    && Array.isArray(v.configurationFiles) && v.configurationFiles.length <= 32 && v.configurationFiles.every(c => object(c) && exact(c, ['id', 'file', 'sha256']) && preservationId(c.id) && preservationText(c.file) && preservationHash(c.sha256))
    && uniqueIds(v.configurationFiles as { id: string }[]) && Array.isArray(v.profileSnapshots) && v.profileSnapshots.length <= limits.profiles
    && v.profileSnapshots.every(p => object(p) && exact(p, ['id', 'directory', 'lockFile', 'lockSha256']) && preservationId(p.id) && preservationText(p.directory) && preservationText(p.lockFile) && preservationHash(p.lockSha256))
    && uniqueIds(v.profileSnapshots as { id: string }[]) && (v.apiDataSnapshot === null || object(v.apiDataSnapshot) && exact(v.apiDataSnapshot, ['directory', 'manifestSha256']) && preservationText(v.apiDataSnapshot.directory) && preservationHash(v.apiDataSnapshot.manifestSha256))
    && Array.isArray(v.supplementaryFiles) && v.supplementaryFiles.length <= limits.supplementary
    && v.supplementaryFiles.every(s => object(s) && exact(s, ['id', 'file', 'sha256', 'purpose']) && preservationId(s.id) && preservationText(s.file) && preservationHash(s.sha256) && purpose(s.purpose))
    && uniqueIds(v.supplementaryFiles as { id: string }[]) && references(v);
}
export function isPreservationInventory(v: unknown, capacity:InstallationCapacity='standard'): v is PreservationInventory {
  if(!isInstallationCapacity(capacity))return false;
  const limits=installationPreservationLimits(capacity);
  if (!object(v) || !exact(v, ['directories', 'files', 'bytes', 'sha256']) || !Array.isArray(v.directories) || v.directories.length > limits.directories || !v.directories.every(isPreservationPath)
    || !Array.isArray(v.files) || v.files.length > limits.files || !v.files.every(file) || !integer(v.bytes, limits.bytes) || !preservationHash(v.sha256)) return false;
  const all = [...v.directories, ...v.files.map(f => f.path)], dirs = new Set(v.directories);
  return new Set(all.map(p => p.toLowerCase())).size === all.length && v.files.reduce((total, f) => total + f.bytes, 0) === v.bytes
    && JSON.stringify(v.directories) === JSON.stringify([...v.directories].sort()) && JSON.stringify(v.files.map(f => f.path)) === JSON.stringify(v.files.map(f => f.path).sort())
    && all.every(p => !p.includes('/') || dirs.has(p.slice(0, p.lastIndexOf('/'))));
}
export const canonicalPreservationInventory = (v: Omit<PreservationInventory, 'sha256'>) => JSON.stringify([v.directories, v.files.map(f => [f.path, f.bytes, f.sha256]), v.bytes]);
export function isInstallationPreservationGaps(v: unknown): v is InstallationPreservation['gaps'] {
  if (!object(v) || !exact(v, ['observationIncomplete', 'unavailableImageSelections', 'unconfirmedConfigurationIds', 'unreferencedMounts', 'externalNotPreserved']) || typeof v.observationIncomplete !== 'boolean'
    || !['unavailableImageSelections', 'unconfirmedConfigurationIds', 'externalNotPreserved'].every(key => Array.isArray(v[key]) && (v[key] as unknown[]).length <= 128 && (v[key] as unknown[]).every(preservationId) && new Set(v[key] as string[]).size === (v[key] as string[]).length)
    || !Array.isArray(v.unreferencedMounts) || v.unreferencedMounts.length > 2048 || !v.unreferencedMounts.every(m => object(m) && exact(m, ['selectionId', 'destination']) && preservationId(m.selectionId) && preservationText(m.destination))) return false;
  return new Set(v.unreferencedMounts.map(m => (m as { selectionId: string; destination: string }).selectionId + '\0' + (m as { destination: string }).destination)).size === v.unreferencedMounts.length;
}
export function isInstallationPreservation(v: unknown): v is InstallationPreservation {
  const research=object(v)&&v.schemaVersion==='sodpub-installation-preservation-2'&&v.capacity==='research';
  const limits=installationPreservationLimits(research?'research':'standard'),dataLimits=apiDataSnapshotLimits(research?'research':'standard');
  if (!object(v) || !exact(v, ['schemaVersion', 'preservationId', 'startedAt', 'finishedAt', 'version', 'collector', 'request', 'attempt', 'deployment', 'images', 'configurationFiles', 'profiles', 'apiDataSnapshot', 'supplementaryFiles', 'mountReferences', 'externalDependencies', 'gaps', 'inventory', 'scope', ...(research?['capacity']:[])])
    || (v.schemaVersion !== 'sodpub-installation-preservation-1'&&!research) || !uuid(v.preservationId) || !date(v.startedAt) || !date(v.finishedAt) || !preservationText(v.version, 40)
    || !object(v.collector) || !exact(v.collector, ['node', 'platform', 'arch', 'executionMode']) || !preservationText(v.collector.node, 40) || !preservationText(v.collector.platform, 40) || !preservationText(v.collector.arch, 40)
    || (v.collector.executionMode !== 'typescript-source' && v.collector.executionMode !== 'compiled-js')
    || !proof(v.request, limits.requestBytes) || !proof(v.attempt, limits.metadataBytes)
    || !object(v.deployment) || !exact(v.deployment, ['file', 'sha256', 'captureId', 'installationId', 'state']) || v.deployment.file !== 'deployment/capture.json' || !preservationHash(v.deployment.sha256)
    || !uuid(v.deployment.captureId) || !preservationText(v.deployment.installationId, 80) || typeof v.deployment.state !== 'string' || !['complete', 'partial'].includes(v.deployment.state)
    || !Array.isArray(v.images) || v.images.length > 16 || !v.images.every(image => object(image) && exact(image, ['file', 'image', 'archive']) && isDeploymentImage(image.image) && isDeploymentImageArchive(image.archive)
      && image.archive.imageId === image.image.id && image.file === 'images/' + image.image.id.slice(7) + '.tar') || new Set(v.images.map(image => image.image.id)).size !== v.images.length
    || !Array.isArray(v.configurationFiles) || v.configurationFiles.length > 32 || !v.configurationFiles.every(c => object(c) && exact(c, ['id', 'file', 'proof', 'observationBinding']) && preservationId(c.id)
      && c.file === 'configuration/' + c.id + '.bin' && proof(c.proof, limits.configurationBytes) && (c.observationBinding === 'matched' || c.observationBinding === 'unconfirmed')) || !uniqueIds(v.configurationFiles)
    || !Array.isArray(v.profiles) || v.profiles.length > limits.profiles || !v.profiles.every(p => object(p) && exact(p, ['id', 'lockFile', 'lock', 'files']) && preservationId(p.id)
      && p.lockFile === 'profiles/' + p.id + '/lock.json' && proof(p.lock, INSTALLATION_PRESERVATION_LIMITS.metadataBytes) && Array.isArray(p.files) && p.files.length <= 64 && p.files.every(file)) || !uniqueIds(v.profiles)
    || !(v.apiDataSnapshot === null || object(v.apiDataSnapshot) && exact(v.apiDataSnapshot, ['directory', 'manifestSha256', 'snapshotId', 'version', 'files', 'bytes']) && v.apiDataSnapshot.directory === 'api-data'
      && preservationHash(v.apiDataSnapshot.manifestSha256) && uuid(v.apiDataSnapshot.snapshotId) && preservationText(v.apiDataSnapshot.version, 40) && integer(v.apiDataSnapshot.files, dataLimits.files) && integer(v.apiDataSnapshot.bytes, dataLimits.bytes))
    || !Array.isArray(v.supplementaryFiles) || v.supplementaryFiles.length > limits.supplementary || !v.supplementaryFiles.every(s => object(s) && exact(s, ['id', 'file', 'proof', 'purpose']) && preservationId(s.id)
      && s.file === 'supplementary/' + s.id + '.bin' && proof(s.proof) && purpose(s.purpose)) || !uniqueIds(v.supplementaryFiles) || !references(v)
    || !isInstallationPreservationGaps(v.gaps)
    || !isPreservationInventory(v.inventory,research?'research':'standard') || !object(v.scope) || !exact(v.scope, Object.keys(INSTALLATION_PRESERVATION_SCOPE)) || Object.entries(INSTALLATION_PRESERVATION_SCOPE).some(([key, value]) => (v.scope as Record<string, unknown>)[key] !== value)) return false;
  return true;
}
