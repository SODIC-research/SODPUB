/** Browser-safe build observations. A valid checksum is not a signature or image proof. */
export const BUILD_IDENTITY_SCHEMA = 'sodpub-build-identity-1' as const;
export const BUILD_SUMMARY_SCHEMA = 'sodpub-build-summary-1' as const;
export const BUILD_COMPONENTS = ['api', 'worker', 'frontend', 'monitor'] as const;
export type BuildComponent = typeof BUILD_COMPONENTS[number];
export const BUILD_LIMITS = { files: 8192, fileBytes: 32 * 1024 * 1024, bytes: 256 * 1024 * 1024, manifest: 4 * 1024 * 1024,
  response: 65536, findings: 20, entries: 32768 } as const;
export const BUILD_INPUT_ROOTS = ['apps/frontend', 'services/api', 'services/worker', 'services/monitor', 'packages/core', 'infra', 'examples/datasets'] as const;
export const BUILD_INPUT_FILES = ['package.json', 'package-lock.json', 'tsconfig.base.json', 'LICENSE', 'NOTICE', '.dockerignore',
  'scripts/buildIdentity.mjs', 'scripts/fetchDcatProfile.mjs', 'scripts/profileAsset.mjs'] as const;
export const BUILD_OUTPUT_ROOTS: Record<BuildComponent, readonly string[]> = { api: ['packages/core/dist', 'services/api/dist'],
  worker: ['packages/core/dist', 'services/worker/dist'], frontend: ['apps/frontend/dist'], monitor: ['services/monitor/dist', 'services/monitor/public', 'services/monitor/config'] };
export type BuildFile = { path: string; bytes: number; sha256: string };
export type BuildGroupSummary = { sha256: string; fileCount: number; bytes: number };
export type BuildGroup = BuildGroupSummary & { entries: BuildFile[] };
export type BuildBuilder = { node: string; platform: string; arch: string };
export type BuildSummary = {
  schemaVersion: typeof BUILD_SUMMARY_SCHEMA; component: BuildComponent; version: string; mode: 'local' | 'docker'; builder: BuildBuilder;
  source: BuildGroupSummary; output: BuildGroupSummary; baseImages: string[]; identitySha256: string;
  scope: { inputs: 'selected-docker-context-files'; dependencies: 'lockfile-only'; imageDigest: 'not-observed'; signature: 'none' };
};
export type BuildIdentity = Omit<BuildSummary, 'schemaVersion' | 'source' | 'output'> & { schemaVersion: typeof BUILD_IDENTITY_SCHEMA; source: BuildGroup; output: BuildGroup };
export type BuildVerification = { state: 'not-requested' | 'matched' | 'different' | 'unavailable'; checkedFiles: number; changed: number; missing: number; unexpected: number;
  findings: Array<{ path: string; reason: 'changed' | 'missing' | 'unexpected' }>; findingsTruncated: boolean };
export type BuildObservation = { schemaVersion: 'sodpub-build-observation-1'; observedAt: string; applicationVersion: string;
  executionMode: 'typescript-source' | 'compiled-js'; runtime: BuildBuilder; recordState: 'absent' | 'valid' | 'invalid' | 'unavailable';
  record: BuildSummary | null; verification: BuildVerification };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const number = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const version = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && /^\d+\.\d+\.\d+$/.test(v);
export const buildSafePath = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 512 && !/[\x00-\x1f\x7f\\]/.test(v) && !v.split('/').some(p => !p || p === '.' || p === '..') && !v.includes(':');
export const buildInputExcluded = (relative: string) => relative.split('/').some(p => ['node_modules', 'dist', '.sodpub-build', 'test-results', 'playwright-report', 'coverage'].includes(p)
  || p === '.env' || p.startsWith('.env.')) || /\.(?:log|tsbuildinfo)$/.test(relative) || /^(?:apps|services|packages)\/[^/]+\/data(?:\/|$)/.test(relative);
export const buildOutputExcluded = (relative: string) => relative === 'apps/frontend/dist/sodpub-build.json';
export function buildFileAllowed(component: BuildComponent, group: 'source' | 'output', relative: string) {
  if (!buildSafePath(relative)) return false;
  return group === 'source' ? !buildInputExcluded(relative) && (BUILD_INPUT_FILES.some(p => p === relative) || BUILD_INPUT_ROOTS.some(p => relative.startsWith(p + '/')))
    : !buildOutputExcluded(relative) && BUILD_OUTPUT_ROOTS[component].some(p => relative.startsWith(p + '/'));
}
function builder(v: unknown): v is BuildBuilder { return object(v) && exact(v, ['node', 'platform', 'arch']) && typeof v.node === 'string' && v.node.length <= 40 && /^v\d+\.\d+\.\d+$/.test(v.node)
  && typeof v.platform === 'string' && /^[a-z0-9_]{1,32}$/.test(v.platform) && typeof v.arch === 'string' && /^[a-z0-9_]{1,32}$/.test(v.arch); }
function groupSummary(v: unknown): v is BuildGroupSummary { return object(v) && exact(v, ['sha256', 'fileCount', 'bytes']) && hash(v.sha256) && number(v.fileCount, BUILD_LIMITS.files) && Number(v.fileCount) > 0 && number(v.bytes, BUILD_LIMITS.bytes); }
export const buildGroupSummary = ({ sha256, fileCount, bytes }: BuildGroupSummary): BuildGroupSummary => ({ sha256, fileCount, bytes });
export function buildSummary(value: BuildIdentity): BuildSummary { return { ...value, schemaVersion: BUILD_SUMMARY_SCHEMA, source: buildGroupSummary(value.source), output: buildGroupSummary(value.output) }; }
export const canonicalBuildGroup = (value: BuildGroup) => JSON.stringify(value.entries.map(({ path, bytes, sha256 }) => [path, bytes, sha256]));
export const canonicalBuildIdentity = (value: BuildSummary | BuildIdentity) => JSON.stringify([BUILD_IDENTITY_SCHEMA, value.component, value.version, value.mode,
  value.builder.node, value.builder.platform, value.builder.arch, [value.source.sha256, value.source.fileCount, value.source.bytes], [value.output.sha256, value.output.fileCount, value.output.bytes], value.baseImages]);
export function isBuildSummary(v: unknown): v is BuildSummary {
  if (!object(v) || !exact(v, ['schemaVersion', 'component', 'version', 'mode', 'builder', 'source', 'output', 'baseImages', 'scope', 'identitySha256']) || v.schemaVersion !== BUILD_SUMMARY_SCHEMA
    || !BUILD_COMPONENTS.includes(v.component as BuildComponent) || !version(v.version) || typeof v.mode !== 'string' || !['local', 'docker'].includes(v.mode) || !builder(v.builder)
    || !groupSummary(v.source) || !groupSummary(v.output) || !hash(v.identitySha256) || !Array.isArray(v.baseImages) || !v.baseImages.length || v.baseImages.length > 8
    || v.baseImages.some((p, i, all) => typeof p !== 'string' || p.length > 300 || !/^[a-zA-Z0-9./:_-]+@sha256:[a-f0-9]{64}$/.test(p) || i > 0 && String(all[i - 1]) >= p)
    || !object(v.scope) || !exact(v.scope, ['inputs', 'dependencies', 'imageDigest', 'signature'])) return false;
  return v.scope.inputs === 'selected-docker-context-files' && v.scope.dependencies === 'lockfile-only' && v.scope.imageDigest === 'not-observed' && v.scope.signature === 'none';
}
export function isBuildIdentity(v: unknown): v is BuildIdentity {
  if (!object(v) || v.schemaVersion !== BUILD_IDENTITY_SCHEMA || !object(v.source) || !object(v.output)) return false;
  if (!isBuildSummary({ ...v, schemaVersion: BUILD_SUMMARY_SCHEMA, source: buildGroupSummary(v.source as BuildGroup), output: buildGroupSummary(v.output as BuildGroup) })) return false;
  for (const name of ['source', 'output'] as const) {
    const group = v[name]; if (!object(group) || !exact(group, ['sha256', 'fileCount', 'bytes', 'entries']) || !Array.isArray(group.entries) || group.entries.length !== group.fileCount) return false;
    let bytes = 0, previous = '';
    for (const file of group.entries) {
      if (!object(file) || !exact(file, ['path', 'bytes', 'sha256']) || typeof file.path !== 'string' || !buildFileAllowed(v.component as BuildComponent, name, file.path)
        || file.path <= previous || !number(file.bytes, BUILD_LIMITS.fileBytes) || !hash(file.sha256)) return false;
      bytes += Number(file.bytes); previous = file.path;
    }
    if (bytes !== group.bytes) return false;
  }
  return true;
}
export function isBuildObservation(v: unknown): v is BuildObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'applicationVersion', 'executionMode', 'runtime', 'recordState', 'record', 'verification']) || v.schemaVersion !== 'sodpub-build-observation-1'
    || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt)) || !version(v.applicationVersion) || !builder(v.runtime)
    || typeof v.executionMode !== 'string' || !['typescript-source', 'compiled-js'].includes(v.executionMode) || typeof v.recordState !== 'string' || !['absent', 'valid', 'invalid', 'unavailable'].includes(v.recordState)
    || (v.recordState === 'valid' ? !isBuildSummary(v.record) || v.record.component !== 'api' : v.record !== null)
    || !object(v.verification) || !exact(v.verification, ['state', 'checkedFiles', 'changed', 'missing', 'unexpected', 'findings', 'findingsTruncated'])) return false;
  const f = v.verification;
  const summary = isBuildSummary(v.record) ? v.record : null;
  const differences = Number(f.changed) + Number(f.missing) + Number(f.unexpected);
  return typeof f.state === 'string' && ['not-requested', 'matched', 'different', 'unavailable'].includes(f.state) && number(f.checkedFiles, BUILD_LIMITS.files * 2)
    && [f.changed, f.missing, f.unexpected].every(n => number(n, BUILD_LIMITS.files * 2)) && Array.isArray(f.findings) && f.findings.length <= BUILD_LIMITS.findings && typeof f.findingsTruncated === 'boolean'
    && f.findings.every(row => object(row) && exact(row, ['path', 'reason']) && buildSafePath(row.path) && typeof row.reason === 'string' && ['changed', 'missing', 'unexpected'].includes(row.reason))
    && new Set(f.findings.map(row => (row as { path: string }).path)).size === f.findings.length && f.findings.length <= differences
    && f.findingsTruncated === (differences > f.findings.length)
    && (v.recordState === 'valid' || ['not-requested', 'unavailable'].includes(String(f.state)))
    && (f.state !== 'different' || differences > 0)
    && (f.state !== 'not-requested' || f.checkedFiles === 0 && differences === 0)
    && (f.state !== 'matched' || summary !== null && v.recordState === 'valid' && Number(f.changed) + Number(f.missing) + Number(f.unexpected) === 0 && f.checkedFiles === summary.source.fileCount + summary.output.fileCount);
}
