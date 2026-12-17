import { workbenchDraftJson } from './workbenchDrafts.js';

export const API_DATA_SNAPSHOT_LIMITS = { files: 10000, directories: 4096, depth: 32, path: 512,
  fileBytes: 512 * 1024 * 1024, bytes: 2 * 1024 * 1024 * 1024, manifestBytes: 8 * 1024 * 1024 } as const;
export const API_DATA_SNAPSHOT_CAPACITIES = { standard: API_DATA_SNAPSHOT_LIMITS,
  research: { ...API_DATA_SNAPSHOT_LIMITS, files: 100000, directories: 32768, bytes: 32 * 1024 * 1024 * 1024, manifestBytes: 64 * 1024 * 1024 } } as const;
export type ApiDataSnapshotCapacity = keyof typeof API_DATA_SNAPSHOT_CAPACITIES;
export const isApiDataSnapshotCapacity = (v:unknown):v is ApiDataSnapshotCapacity => v==='standard'||v==='research';
export const apiDataSnapshotLimits = (capacity:ApiDataSnapshotCapacity) => API_DATA_SNAPSHOT_CAPACITIES[capacity];
export const API_DATA_TRANSIENT_NAMES = ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json'] as const;
export type ApiDataInventory = { directories: string[]; files: { path: string; bytes: number; sha256: string }[]; bytes: number };
export type ApiDataSnapshotManifestLegacy = ApiDataInventory & { schemaVersion: 'sodpub-api-data-snapshot-1'; snapshotId: string;
  createdAt: string; version: string; actor: string; rationale: string; sourceRevision: string;
  semantics: { scope: 'api-data-directory'; consistency: 'cooperating-offline-owner'; authenticity: 'not-attested';
    externalServices: 'not-included'; configuration: 'not-collected-separately'; ownershipClaims: 'not-included'; approval: 'not-granted' } };
export type ApiDataSnapshotManifest = ApiDataSnapshotManifestLegacy | (Omit<ApiDataSnapshotManifestLegacy,'schemaVersion'> & {
  schemaVersion:'sodpub-api-data-snapshot-2';capacity:'research'});
export type ApiDataRestorationReceiptLegacy = { schemaVersion: 'sodpub-api-data-restoration-1'; restorationId: string; snapshotId: string;
  manifestSha256: string; startedAt: string; finishedAt: string; actor: string; rationale: string;
  next: 'configure-this-new-data-directory-and-start-one-matching-api-explicitly'; sourceVersion: string; destinationVersion: string;
  restoredFiles: number; restoredBytes: number; semantics: ApiDataSnapshotManifest['semantics'] };
export type ApiDataRestorationReceipt = ApiDataRestorationReceiptLegacy | (Omit<ApiDataRestorationReceiptLegacy,'schemaVersion'> & {
  schemaVersion:'sodpub-api-data-restoration-2';capacity:'research'});
export const apiDataManifestCapacity = (manifest:ApiDataSnapshotManifest):ApiDataSnapshotCapacity => manifest.schemaVersion==='sodpub-api-data-snapshot-2'?'research':'standard';
export const apiDataRestorationCapacity = (receipt:ApiDataRestorationReceipt):ApiDataSnapshotCapacity => receipt.schemaVersion==='sodpub-api-data-restoration-2'?'research':'standard';
export const API_DATA_SNAPSHOT_SEMANTICS: ApiDataSnapshotManifest['semantics'] = { scope: 'api-data-directory', consistency: 'cooperating-offline-owner',
  authenticity: 'not-attested', externalServices: 'not-included', configuration: 'not-collected-separately', ownershipClaims: 'not-included', approval: 'not-granted' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(name => Object.hasOwn(v, name));
export const isSnapshotHash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
export const isSnapshotId = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
export function isSnapshotPath(v: unknown): v is string {
  if (typeof v !== 'string' || !v || v.length > API_DATA_SNAPSHOT_LIMITS.path) return false;
  const parts = v.split('/');
  return parts.length <= API_DATA_SNAPSHOT_LIMITS.depth && !API_DATA_TRANSIENT_NAMES.some(name => parts[0] === name)
    && parts.every(part => part.length > 0 && part !== '.' && part !== '..' && !/[\u0000-\u001f<>:"\\|?*]/.test(part)
      && !/[. ]$/.test(part) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part) && new TextEncoder().encode(part).length <= 255);
}
export function isApiDataInventory(v: unknown, capacity:ApiDataSnapshotCapacity='standard', restorationAllowance=false): v is ApiDataInventory {
  if(!isApiDataSnapshotCapacity(capacity))return false;
  const limits=apiDataSnapshotLimits(capacity),extra=restorationAllowance?1:0;
  if (!object(v) || !keys(v, ['directories', 'files', 'bytes']) || !Array.isArray(v.directories) || !Array.isArray(v.files)
    || v.directories.length > limits.directories+extra || v.files.length > limits.files+extra
    || !v.directories.every(isSnapshotPath) || !Number.isSafeInteger(v.bytes) || Number(v.bytes) < 0 || Number(v.bytes) > limits.bytes+(restorationAllowance?16384:0)) return false;
  const filePaths: string[] = []; let total = 0;
  for (const file of v.files) {
    if (!object(file) || !keys(file, ['path', 'bytes', 'sha256']) || !isSnapshotPath(file.path) || !isSnapshotHash(file.sha256)
      || !Number.isSafeInteger(file.bytes) || Number(file.bytes) < 0 || Number(file.bytes) > limits.fileBytes) return false;
    filePaths.push(file.path); total += Number(file.bytes);
  }
  const paths = [...v.directories, ...filePaths];
  if (new Set(paths.map(p => p.toLowerCase())).size !== paths.length || total !== v.bytes
    || JSON.stringify(v.directories) !== JSON.stringify([...v.directories].sort()) || JSON.stringify(filePaths) !== JSON.stringify([...filePaths].sort())) return false;
  const directories = new Set(v.directories);
  return paths.every(p => !p.includes('/') || directories.has(p.slice(0, p.lastIndexOf('/'))));
}
export const apiDataInventoryInput = (value: ApiDataInventory) => ({ directories: value.directories, files: value.files, bytes: value.bytes });
export const apiDataSnapshotRevisionInput = (value:ApiDataInventory,capacity:ApiDataSnapshotCapacity) => capacity==='standard'?apiDataInventoryInput(value):{capacity,inventory:apiDataInventoryInput(value)};
export function isApiDataSnapshotManifest(v: unknown): v is ApiDataSnapshotManifest {
  const research=object(v)&&v.schemaVersion==='sodpub-api-data-snapshot-2'&&v.capacity==='research';
  if (!object(v) || !keys(v, ['schemaVersion', 'snapshotId', 'createdAt', 'version', 'actor', 'rationale', 'sourceRevision', 'semantics', 'directories', 'files', 'bytes',...(research?['capacity']:[])])
    || (v.schemaVersion !== 'sodpub-api-data-snapshot-1'&&!research) || !isSnapshotId(v.snapshotId) || typeof v.createdAt !== 'string'
    || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v.createdAt) || !Number.isFinite(Date.parse(v.createdAt))
    || typeof v.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(v.version) || !isSnapshotHash(v.sourceRevision)
    || !['actor', 'rationale'].every(name => typeof v[name] === 'string' && (v[name] as string).trim() === v[name] && (v[name] as string).length > 0 && (v[name] as string).length <= (name === 'actor' ? 200 : 2000))
    || workbenchDraftJson(v.semantics) !== workbenchDraftJson(API_DATA_SNAPSHOT_SEMANTICS)) return false;
  return isApiDataInventory({ directories: v.directories, files: v.files, bytes: v.bytes },research?'research':'standard');
}
export function isApiDataRestorationReceipt(v: unknown): v is ApiDataRestorationReceipt {
  const research=object(v)&&v.schemaVersion==='sodpub-api-data-restoration-2'&&v.capacity==='research',limits=apiDataSnapshotLimits(research?'research':'standard');
  if (!object(v) || !keys(v, ['schemaVersion', 'restorationId', 'snapshotId', 'manifestSha256', 'startedAt', 'finishedAt', 'actor', 'rationale',
    'next', 'sourceVersion', 'destinationVersion', 'restoredFiles', 'restoredBytes', 'semantics',...(research?['capacity']:[])]) || (v.schemaVersion !== 'sodpub-api-data-restoration-1'&&!research)
    || !isSnapshotId(v.restorationId) || !isSnapshotId(v.snapshotId) || !isSnapshotHash(v.manifestSha256)
    || !['startedAt', 'finishedAt'].every(key => typeof v[key] === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v[key] as string) && Number.isFinite(Date.parse(v[key] as string)))
    || !['actor', 'rationale'].every(key => typeof v[key] === 'string' && (v[key] as string).length > 0 && (v[key] as string).trim() === v[key] && (v[key] as string).length <= (key === 'actor' ? 200 : 2000))
    || !['sourceVersion', 'destinationVersion'].every(key => typeof v[key] === 'string' && /^\d+\.\d+\.\d+$/.test(v[key] as string))
    || v.next !== 'configure-this-new-data-directory-and-start-one-matching-api-explicitly' || !Number.isSafeInteger(v.restoredFiles) || Number(v.restoredFiles) < 0
    || Number(v.restoredFiles) > limits.files || !Number.isSafeInteger(v.restoredBytes) || Number(v.restoredBytes) < 0 || Number(v.restoredBytes) > limits.bytes) return false;
  return workbenchDraftJson(v.semantics) === workbenchDraftJson(API_DATA_SNAPSHOT_SEMANTICS);
}
