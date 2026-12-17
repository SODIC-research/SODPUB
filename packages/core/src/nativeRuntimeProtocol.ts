import { preservationHash, preservationId, preservationText, isPreservationPath, type PreservationProof } from './installationPreservationProtocol.js';
import { portalChangeId } from './portalTargets.js';
export const NATIVE_RUNTIME_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 2 * 1024 * 1024, environment: 128, environmentFiles: 8, configurationBytes: 4 * 1024 * 1024, changes: 512, operationMs: 4 * 60 * 60 * 1000 } as const;
export const NATIVE_HOST_ENVIRONMENT = ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','HOME','USERPROFILE','TZ','LANG','LC_ALL','LC_CTYPE','COMSPEC'] as const;
export const NATIVE_MANAGED_ENVIRONMENT = ['NODE_ENV','PORT','SODPUB_BIND_HOST','SODPUB_NATIVE_RUNTIME_CONTRACT','SODPUB_DATA_DIR','SODPUB_AUTO_APPROVE','SODPUB_SHUTDOWN_TIMEOUT_MS','SODPUB_DCAT_PROFILE_CACHE','SODPUB_FRONTEND_HEALTH_URL','DOTENV_CONFIG_PATH'] as const;
export const nativeEnvironmentName = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(v);
export const nativeEnvironmentText = (v: unknown): v is string => typeof v === 'string' && v.length <= 8192 && !v.includes('\0');
export const nativeForbiddenEnvironment = (name: string) => ['NODE_OPTIONS','NODE_PATH','NODE_CHANNEL_FD','NODE_CHANNEL_SERIALIZATION_MODE','NODE_UNIQUE_ID','SODPUB_DEVELOPMENT_SESSION','DOTENV_KEY','LD_PRELOAD','LD_LIBRARY_PATH','DYLD_INSERT_LIBRARIES','DYLD_LIBRARY_PATH'].includes(name.toUpperCase())
  || name.toUpperCase().startsWith('DOTENV_CONFIG_') && name.toUpperCase() !== 'DOTENV_CONFIG_PATH';
export function nativeBindHost(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 128) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(v)) return v.split('.').every(p => Number(p) <= 255 && String(Number(p)) === p);
  if (!v.includes(':') || !/^[0-9a-fA-F:.]+$/.test(v)) return false;
  try { return new URL('http://[' + v + ']:1').hostname.startsWith('['); } catch { return false; }
}
export function nativeHttpOrigin(host:string,port:number):string {
  const value=new URL('http://'+(host.includes(':')?'['+host+']':host)+':'+port);
  if(value.hostname==='0.0.0.0')value.hostname='127.0.0.1';else if(value.hostname==='[::]')value.hostname='[::1]';return value.origin;
}
export type NativeEnvironmentValue = { kind: 'literal'; value: string } | { kind: 'configuration'; id: string } | { kind: 'profile'; id: string } | { kind: 'api-data-file'; path: string };
export type NativeRuntimeRequest = { schemaVersion: 'sodpub-native-runtime-request-1'; installation: { directory: string; manifestSha256: string };
  actor: string; rationale: string; data: 'restored' | 'fresh'; profileId: string | null; hostEnvironment: string[];
  environmentFiles: Array<{ id: string; format: 'dotenv' | 'json' }>; environmentOverrides: Record<string, NativeEnvironmentValue>;
  api: { host: string; port: number; shutdownTimeoutMs: number }; frontend: { host: string; port: number } };
export type NativeHostEnvironment = { schemaVersion: 'sodpub-native-host-environment-1'; values: Record<string, string> };
export type NativeEnvironmentChange = { name: string; kind: 'host' | 'configuration' | 'override' | 'managed' | 'removed'; sourceId: string | null; beforeSha256: string | null; afterSha256: string | null };
export type NativeRuntimeDefinition = { data: { kind: 'restored' | 'fresh'; directory: string }; profile: { id: string; directory: string } | null;
  sources: Array<{ id: string; format: 'dotenv' | 'json'; file: string; proof: PreservationProof }>;
  parser: { version: string; node: string; main: PreservationProof; package: PreservationProof }; changes: NativeEnvironmentChange[] };
export type NativeProcessDefinition = { role: 'api' | 'frontend'; executable: string; args: string[]; cwd: string; environment: Record<string, string>;
  files: Array<{ path: string; proof: PreservationProof }> };
export type NativeLaunch = { schemaVersion: 'sodpub-native-launch-1'; api: NativeProcessDefinition; frontend: NativeProcessDefinition };
export const NATIVE_RUNTIME_SCOPE = { sensitivity: 'private-unredacted', phase: 'before-first-start', configuration: 'selected-originals-and-explicit-overrides',
  environment: 'resolved-values-without-ambient-inheritance', dotenv: 'explicit-empty-file-at-api-start', parser: 'observed-current-files-not-loaded-byte-attestation',
  contracts: 'declared-not-executed', externalPaths: 'literal-contents-unmeasured', osLibraries: 'not-preserved', readiness: 'not-established',
  modulesInstalled: false, retainedCodeExecuted: false, servicesStarted: false, signature: 'none' } as const;
export type NativeRuntime = { schemaVersion: 'sodpub-native-runtime-1'; runtimeId: string; startedAt: string; finishedAt: string; actor: string; rationale: string;
  assembly: { directory: string; manifestSha256: string; assemblyId: string; sourceSha256: string };
  request: PreservationProof; attempt: PreservationProof; hostEnvironment: PreservationProof; launch: PreservationProof; emptyEnvironment: PreservationProof;
  definition: NativeRuntimeDefinition; scope: typeof NATIVE_RUNTIME_SCOPE; state: 'configured-not-started' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const integer = (v: unknown, minimum: number, maximum: number) => Number.isSafeInteger(v) && Number(v) >= minimum && Number(v) <= maximum;
const text = (v: unknown) => preservationText(v);
const date = (v: unknown) => preservationText(v,40) && Number.isFinite(Date.parse(v));
const proof = (v: unknown, maximum = NATIVE_RUNTIME_LIMITS.metadataBytes): v is PreservationProof => object(v) && exact(v,['bytes','sha256']) && integer(v.bytes,0,maximum) && preservationHash(v.sha256);
const uniqueNames = (v: string[]) => new Set(v.map(k => k.toUpperCase())).size === v.length;
export function nativeEnvironmentMap(v: unknown): v is Record<string,string> { return object(v) && Object.keys(v).length <= NATIVE_RUNTIME_LIMITS.environment
  && uniqueNames(Object.keys(v)) && Object.entries(v).every(([k,value]) => nativeEnvironmentName(k) && nativeEnvironmentText(value) && !nativeForbiddenEnvironment(k)); }
const pathValue = (v: unknown): v is NativeEnvironmentValue => object(v) && (v.kind === 'literal' ? exact(v,['kind','value']) && nativeEnvironmentText(v.value)
  : v.kind === 'api-data-file' ? exact(v,['kind','path']) && isPreservationPath(v.path) && !v.path.split('/').some(p=>['.api-owner.json','.api-owner-maintenance.json','.api-restore-in-progress.json'].includes(p.toLowerCase()))
  : (v.kind === 'configuration' || v.kind === 'profile') && exact(v,['kind','id']) && preservationId(v.id));
export function isNativeRuntimeRequest(v: unknown): v is NativeRuntimeRequest {
  if (!object(v) || !exact(v,['schemaVersion','installation','actor','rationale','data','profileId','hostEnvironment','environmentFiles','environmentOverrides','api','frontend']) || v.schemaVersion !== 'sodpub-native-runtime-request-1'
    || !object(v.installation) || !exact(v.installation,['directory','manifestSha256']) || !text(v.installation.directory) || !preservationHash(v.installation.manifestSha256)
    || !preservationText(v.actor,200) || v.actor.trim() !== v.actor || !preservationText(v.rationale,2000) || v.rationale.trim() !== v.rationale || !['restored','fresh'].includes(String(v.data)) || !(v.profileId === null || preservationId(v.profileId))
    || !Array.isArray(v.hostEnvironment) || v.hostEnvironment.length > NATIVE_HOST_ENVIRONMENT.length || !v.hostEnvironment.every(k=>nativeEnvironmentName(k) && (NATIVE_HOST_ENVIRONMENT as readonly string[]).includes(k.toUpperCase())) || !uniqueNames(v.hostEnvironment)
    || !Array.isArray(v.environmentFiles) || v.environmentFiles.length > NATIVE_RUNTIME_LIMITS.environmentFiles || !v.environmentFiles.every(f=>object(f) && exact(f,['id','format']) && preservationId(f.id) && ['dotenv','json'].includes(String(f.format)))
    || new Set(v.environmentFiles.map(f=>f.id)).size !== v.environmentFiles.length || !object(v.environmentOverrides) || Object.keys(v.environmentOverrides).length > NATIVE_RUNTIME_LIMITS.environment || !uniqueNames(Object.keys(v.environmentOverrides))
    || !Object.entries(v.environmentOverrides).every(([k,value])=>nativeEnvironmentName(k) && !nativeForbiddenEnvironment(k) && !(NATIVE_MANAGED_ENVIRONMENT as readonly string[]).includes(k.toUpperCase()) && pathValue(value))) return false;
  return object(v.api) && exact(v.api,['host','port','shutdownTimeoutMs']) && nativeBindHost(v.api.host) && integer(v.api.port,1,65535) && integer(v.api.shutdownTimeoutMs,1000,300000)
    && object(v.frontend) && exact(v.frontend,['host','port']) && nativeBindHost(v.frontend.host) && integer(v.frontend.port,1,65535) && v.frontend.port !== v.api.port;
}
export function isNativeHostEnvironment(v: unknown): v is NativeHostEnvironment { return object(v) && exact(v,['schemaVersion','values']) && v.schemaVersion === 'sodpub-native-host-environment-1' && nativeEnvironmentMap(v.values)
  && Object.keys(v.values).every(k=>(NATIVE_HOST_ENVIRONMENT as readonly string[]).includes(k.toUpperCase())); }
function processDefinition(v: unknown): v is NativeProcessDefinition { return object(v) && exact(v,['role','executable','args','cwd','environment','files']) && ['api','frontend'].includes(String(v.role)) && text(v.executable) && text(v.cwd)
  && Array.isArray(v.args) && v.args.length >= 1 && v.args.length <= 16 && v.args.every(text) && nativeEnvironmentMap(v.environment)
  && Array.isArray(v.files) && v.files.length === 2 && v.files.every(f=>object(f) && exact(f,['path','proof']) && text(f.path) && proof(f.proof,512*1024*1024)); }
export function isNativeLaunch(v: unknown): v is NativeLaunch { return object(v) && exact(v,['schemaVersion','api','frontend']) && v.schemaVersion === 'sodpub-native-launch-1'
  && processDefinition(v.api) && v.api.role === 'api' && processDefinition(v.frontend) && v.frontend.role === 'frontend'; }
export function isNativeRuntimeDefinition(v: unknown): v is NativeRuntimeDefinition {
  if (!object(v) || !exact(v,['data','profile','sources','parser','changes']) || !object(v.data) || !exact(v.data,['kind','directory']) || !['restored','fresh'].includes(String(v.data.kind)) || !text(v.data.directory)
    || !(v.profile === null || object(v.profile) && exact(v.profile,['id','directory']) && preservationId(v.profile.id) && text(v.profile.directory))
    || !Array.isArray(v.sources) || v.sources.length > NATIVE_RUNTIME_LIMITS.environmentFiles || !v.sources.every(s=>object(s) && exact(s,['id','format','file','proof']) && preservationId(s.id) && ['dotenv','json'].includes(String(s.format)) && text(s.file) && proof(s.proof,NATIVE_RUNTIME_LIMITS.configurationBytes))
    || new Set(v.sources.map(s=>s.id)).size !== v.sources.length || !object(v.parser) || !exact(v.parser,['version','node','main','package']) || !preservationText(v.parser.version,80) || !preservationText(v.parser.node,80) || !proof(v.parser.main) || !proof(v.parser.package)
    || !Array.isArray(v.changes) || v.changes.length > NATIVE_RUNTIME_LIMITS.changes) return false;
  return v.changes.every(c=>object(c) && exact(c,['name','kind','sourceId','beforeSha256','afterSha256']) && nativeEnvironmentName(c.name)
    && ['host','configuration','override','managed','removed'].includes(String(c.kind)) && (c.sourceId === null || preservationText(c.sourceId,768))
    && (c.beforeSha256 === null || preservationHash(c.beforeSha256)) && (c.afterSha256 === null || preservationHash(c.afterSha256))
    && (c.kind === 'removed' ? preservationHash(c.beforeSha256) && c.afterSha256 === null : preservationHash(c.afterSha256)));
}
export function isNativeRuntime(v: unknown): v is NativeRuntime {
  const scope = object(v) ? v.scope : null;
  return object(v) && exact(v,['schemaVersion','runtimeId','startedAt','finishedAt','actor','rationale','assembly','request','attempt','hostEnvironment','launch','emptyEnvironment','definition','scope','state']) && v.schemaVersion === 'sodpub-native-runtime-1'
    && portalChangeId(v.runtimeId) && date(v.startedAt) && date(v.finishedAt) && preservationText(v.actor,200) && preservationText(v.rationale,2000)
    && object(v.assembly) && exact(v.assembly,['directory','manifestSha256','assemblyId','sourceSha256']) && text(v.assembly.directory) && preservationHash(v.assembly.manifestSha256) && portalChangeId(v.assembly.assemblyId) && preservationHash(v.assembly.sourceSha256)
    && proof(v.request,NATIVE_RUNTIME_LIMITS.requestBytes) && proof(v.attempt) && proof(v.hostEnvironment) && proof(v.launch) && proof(v.emptyEnvironment,0) && isNativeRuntimeDefinition(v.definition)
    && object(scope) && exact(scope,Object.keys(NATIVE_RUNTIME_SCOPE)) && Object.entries(NATIVE_RUNTIME_SCOPE).every(([key,expected])=>scope[key] === expected) && v.state === 'configured-not-started';
}
