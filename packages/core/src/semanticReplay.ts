import { portalChangeId, portalDigest } from './portalTargets.js';
import { normalizeCombinedGraphPolicy, type CombinedGraphPolicy } from './combinedGraphPolicy.js';
export const SEMANTIC_REPLAY_VERSION = 'sodpub-semantic-replay-1' as const;
export const SEMANTIC_SOFTWARE_VERSION = 'sodpub-semantic-software-1' as const;
export const SEMANTIC_REPLAY_LIMITS = { softwareFiles: 4096, softwareFileBytes: 4 * 1024 * 1024, softwareBytes: 64 * 1024 * 1024,
  softwareJsonBytes: 1024 * 1024, rdfBytes: 16 * 1024 * 1024, evidenceBytes: 2 * 1024 * 1024, receiptBytes: 256 * 1024 } as const;
export type SemanticSoftware = { schemaVersion: typeof SEMANTIC_SOFTWARE_VERSION; observedAt: string; identitySha256: string;
  mode: 'typescript' | 'compiled'; runtime: { node: string; platform: string; arch: string; timezone: string; locale: string };
  files: Array<{ path: string; bytes: number; sha256: string }>;
  scope: { observedFiles: 'api-code-compiled-core-and-package-lock-notices'; dependencies: 'lockfile-only-not-installed-bytes';
    loadedModules: 'not-attested'; interpreterBinaryAndFlags: 'not-preserved'; externalEnvironment: 'not-preserved' } };
export type SemanticSoftwareSummary = Pick<SemanticSoftware, 'identitySha256' | 'mode' | 'runtime'> & { files: number; bytes: number };
export type SemanticReplayPlan = { schemaVersion: typeof SEMANTIC_REPLAY_VERSION; observedAt: string; revision: string; jobId: string; referenceRevision: string;
  reference: { evidenceSha256: string; turtleSha256: string; bytes: number; triples: number; methodVersion: string; sourceSha256: string; csvwSha256: string; graphPolicy: CombinedGraphPolicy | null };
  snapshot: { snapshotId: string; manifestSha256: string; restorationId: string; receiptSha256: string; files: number; bytes: number };
  policy: 'recorded' | 'current'; originalSoftware: SemanticSoftwareSummary | null; currentSoftware: SemanticSoftwareSummary; softwareMatches: boolean | null;
  scope: { source: 'complete-verified-restoration-before-first-start'; comparison: 'exact-rdf-bytes-generator-revision-and-source-bindings';
    approvalsGranted: false; portalRequests: false; backgroundWorkReplayed: false; originalEvidenceRewritten: false; originalSoftwareExecuted: false } };
export type SemanticReplayResult = { schemaVersion: 'sodpub-semantic-replay-result-1'; attemptId: string; planRevision: string; actor: string; rationale: string;
  startedAt: string; finishedAt: string; status: 'matched' | 'different' | 'failed'; jobId: string; referenceRevision: string; policy: SemanticReplayPlan['policy'];
  originalSoftwareIdentitySha256: string | null; replaySoftwareIdentitySha256: string; originalSoftwareMatches: boolean | null;
  expected: SemanticReplayPlan['reference']; actual: null | { revision: string; turtleSha256: string; bytes: number; triples: number; methodVersion: string; sourceSha256: string; csvwSha256: string; graphPolicyPassed: boolean };
  checks: { rdfBytes: boolean | null; revision: boolean | null; generator: boolean | null; triples: boolean | null; sourceBindings: boolean | null;
    restorationAfter: boolean; softwareAfter: boolean }; sourceOwnership: 'released-after-settlement' | 'retained-after-generator-failure' | 'unconfirmed'; error: string | null;
  artifacts: Array<{ path: string; bytes: number; sha256: string }> };
export const SEMANTIC_REPLAY_ARTIFACTS = ['attempt.json', 'current-software.json', 'reference-evidence.json', 'reference.ttl', 'reference-software.json', 'replayed.ttl', 'replayed-preview.json'] as const;
export const SEMANTIC_REPLAY_ARTIFACT_LIMITS: Record<typeof SEMANTIC_REPLAY_ARTIFACTS[number], number> = { 'attempt.json': SEMANTIC_REPLAY_LIMITS.receiptBytes,
  'current-software.json': SEMANTIC_REPLAY_LIMITS.softwareJsonBytes, 'reference-software.json': SEMANTIC_REPLAY_LIMITS.softwareJsonBytes,
  'reference-evidence.json': SEMANTIC_REPLAY_LIMITS.evidenceBytes, 'replayed-preview.json': SEMANTIC_REPLAY_LIMITS.evidenceBytes,
  'reference.ttl': SEMANTIC_REPLAY_LIMITS.rdfBytes, 'replayed.ttl': SEMANTIC_REPLAY_LIMITS.rdfBytes };
export function semanticSoftwareContent(v: SemanticSoftware) { const { observedAt: _at, identitySha256: _id, ...content } = v; return JSON.stringify(content); }
export function semanticReplayPlanContent(v: SemanticReplayPlan) { const { observedAt: _at, revision: _revision, ...content } = v; return JSON.stringify(content); }
export const semanticSoftwareSummary = (v: SemanticSoftware): SemanticSoftwareSummary => ({ identitySha256: v.identitySha256, mode: v.mode, runtime: { ...v.runtime }, files: v.files.length, bytes: v.files.reduce((n, f) => n + f.bytes, 0) });
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const text = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 30 && Number.isFinite(Date.parse(v));
const count = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const runtime = (v: unknown): v is SemanticSoftware['runtime'] => object(v) && exact(v, ['node', 'platform', 'arch', 'timezone', 'locale']) && /^v\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(String(v.node))
  && text(v.platform, 80) && text(v.arch, 80) && text(v.timezone, 200) && text(v.locale, 200);
export function semanticSoftwarePath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 512 || /[\\:\u0000-\u001f]/.test(value) || value.split('/').some(p => !p || p === '.' || p === '..' || /[. ]$/.test(p))) return false;
  return ['package.json', 'package-lock.json', 'packages/core/package.json', 'services/api/package.json', 'LICENSE', 'NOTICE'].includes(value)
    || /^services\/api\/(src\/.*\.ts|dist\/.*\.js)$/.test(value) || /^packages\/core\/dist\/.*\.js$/.test(value);
}
export function isSemanticSoftware(v: unknown): v is SemanticSoftware {
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'identitySha256', 'mode', 'runtime', 'files', 'scope']) || v.schemaVersion !== SEMANTIC_SOFTWARE_VERSION
    || !date(v.observedAt) || !portalDigest(v.identitySha256) || !['typescript', 'compiled'].includes(String(v.mode)) || !runtime(v.runtime) || !Array.isArray(v.files)
    || v.files.length < 7 || v.files.length > SEMANTIC_REPLAY_LIMITS.softwareFiles) return false;
  let bytes = 0, previous = ''; const fixed = new Set(['package.json', 'package-lock.json', 'packages/core/package.json', 'services/api/package.json', 'LICENSE', 'NOTICE']);
  let api = false, core = false;
  for (const f of v.files) {
    if (!object(f) || !exact(f, ['path', 'bytes', 'sha256']) || !semanticSoftwarePath(f.path) || f.path <= previous || !count(f.bytes, SEMANTIC_REPLAY_LIMITS.softwareFileBytes) || !portalDigest(f.sha256)) return false;
    previous = f.path; bytes += f.bytes; fixed.delete(f.path);
    if (f.path.startsWith('services/api/') && f.path !== 'services/api/package.json') { api = true; if (!f.path.startsWith(v.mode === 'typescript' ? 'services/api/src/' : 'services/api/dist/')) return false; }
    if (f.path.startsWith('packages/core/dist/')) core = true;
  }
  const s = v.scope;
  return !fixed.size && api && core && bytes <= SEMANTIC_REPLAY_LIMITS.softwareBytes && object(s)
    && exact(s, ['observedFiles', 'dependencies', 'loadedModules', 'interpreterBinaryAndFlags', 'externalEnvironment'])
    && s.observedFiles === 'api-code-compiled-core-and-package-lock-notices' && s.dependencies === 'lockfile-only-not-installed-bytes' && s.loadedModules === 'not-attested'
    && s.interpreterBinaryAndFlags === 'not-preserved' && s.externalEnvironment === 'not-preserved';
}
export function isSemanticExportSoftwareReference(v: unknown): v is { path: 'software.json'; sha256: string; identitySha256: string } {
  return object(v) && exact(v, ['path', 'sha256', 'identitySha256']) && v.path === 'software.json' && portalDigest(v.sha256) && portalDigest(v.identitySha256);
}
export function isSemanticReplayPlan(v: unknown): v is SemanticReplayPlan {
  const summary = (s: unknown): s is SemanticSoftwareSummary => object(s) && exact(s, ['identitySha256', 'mode', 'runtime', 'files', 'bytes']) && portalDigest(s.identitySha256)
    && ['typescript', 'compiled'].includes(String(s.mode)) && runtime(s.runtime) && count(s.files, SEMANTIC_REPLAY_LIMITS.softwareFiles) && Number(s.files) >= 7 && count(s.bytes, SEMANTIC_REPLAY_LIMITS.softwareBytes);
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'revision', 'jobId', 'referenceRevision', 'reference', 'snapshot', 'policy', 'originalSoftware', 'currentSoftware', 'softwareMatches', 'scope'])
    || v.schemaVersion !== SEMANTIC_REPLAY_VERSION || !date(v.observedAt) || !portalDigest(v.revision) || !portalChangeId(v.jobId) || !portalDigest(v.referenceRevision)
    || !['recorded', 'current'].includes(String(v.policy)) || !summary(v.currentSoftware) || !(v.originalSoftware === null || summary(v.originalSoftware))
    || (v.originalSoftware === null ? v.softwareMatches !== null : v.softwareMatches !== (v.originalSoftware.identitySha256 === v.currentSoftware.identitySha256))
    || !object(v.reference) || !exact(v.reference, ['evidenceSha256', 'turtleSha256', 'bytes', 'triples', 'methodVersion', 'sourceSha256', 'csvwSha256', 'graphPolicy'])
    || ![v.reference.evidenceSha256, v.reference.turtleSha256, v.reference.sourceSha256, v.reference.csvwSha256].every(portalDigest)
    || !count(v.reference.bytes, SEMANTIC_REPLAY_LIMITS.rdfBytes) || !count(v.reference.triples, Number.MAX_SAFE_INTEGER) || !text(v.reference.methodVersion, 100)
    || !object(v.snapshot) || !exact(v.snapshot, ['snapshotId', 'manifestSha256', 'restorationId', 'receiptSha256', 'files', 'bytes'])
    || !portalChangeId(v.snapshot.snapshotId) || !portalChangeId(v.snapshot.restorationId) || !portalDigest(v.snapshot.manifestSha256) || !portalDigest(v.snapshot.receiptSha256)
    || !count(v.snapshot.files, 10000) || !count(v.snapshot.bytes, 2 * 1024 * 1024 * 1024)) return false;
  try { if (v.reference.graphPolicy !== null && JSON.stringify(normalizeCombinedGraphPolicy(v.reference.graphPolicy)) !== JSON.stringify(v.reference.graphPolicy)) return false; } catch { return false; }
  const s = v.scope;
  return object(s) && exact(s, ['source', 'comparison', 'approvalsGranted', 'portalRequests', 'backgroundWorkReplayed', 'originalEvidenceRewritten', 'originalSoftwareExecuted'])
    && s.source === 'complete-verified-restoration-before-first-start' && s.comparison === 'exact-rdf-bytes-generator-revision-and-source-bindings'
    && [s.approvalsGranted, s.portalRequests, s.backgroundWorkReplayed, s.originalEvidenceRewritten, s.originalSoftwareExecuted].every(x => x === false);
}
export function isSemanticReplayResult(v: unknown): v is SemanticReplayResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'attemptId', 'planRevision', 'actor', 'rationale', 'startedAt', 'finishedAt', 'status', 'jobId', 'referenceRevision', 'policy',
    'originalSoftwareIdentitySha256', 'replaySoftwareIdentitySha256', 'originalSoftwareMatches', 'expected', 'actual', 'checks', 'sourceOwnership', 'error', 'artifacts'])
    || v.schemaVersion !== 'sodpub-semantic-replay-result-1' || !portalChangeId(v.attemptId) || !portalChangeId(v.jobId) || !portalDigest(v.planRevision) || !portalDigest(v.referenceRevision)
    || !text(v.actor, 200) || !text(v.rationale, 2000) || !date(v.startedAt) || !date(v.finishedAt) || !['matched', 'different', 'failed'].includes(String(v.status))
    || !['recorded', 'current'].includes(String(v.policy)) || !(v.originalSoftwareIdentitySha256 === null || portalDigest(v.originalSoftwareIdentitySha256))
    || !portalDigest(v.replaySoftwareIdentitySha256) || !(v.originalSoftwareMatches === null || typeof v.originalSoftwareMatches === 'boolean')
    || !['released-after-settlement', 'retained-after-generator-failure', 'unconfirmed'].includes(String(v.sourceOwnership)) || !(v.error === null || text(v.error, 100)) || !object(v.checks)
    || !exact(v.checks, ['rdfBytes', 'revision', 'generator', 'triples', 'sourceBindings', 'restorationAfter', 'softwareAfter']) || ![v.checks.rdfBytes, v.checks.revision, v.checks.generator, v.checks.triples, v.checks.sourceBindings].every(x => x === null || typeof x === 'boolean')
    || typeof v.checks.restorationAfter !== 'boolean' || typeof v.checks.softwareAfter !== 'boolean' || !Array.isArray(v.artifacts) || v.artifacts.length > SEMANTIC_REPLAY_ARTIFACTS.length
    || !v.artifacts.every(f => object(f) && exact(f, ['path', 'bytes', 'sha256']) && (SEMANTIC_REPLAY_ARTIFACTS as readonly unknown[]).includes(f.path)
      && count(f.bytes, SEMANTIC_REPLAY_ARTIFACT_LIMITS[f.path as keyof typeof SEMANTIC_REPLAY_ARTIFACT_LIMITS]) && portalDigest(f.sha256)) || new Set(v.artifacts.map(f => f.path)).size !== v.artifacts.length) return false;
  const proof = (p: unknown) => object(p) && portalDigest(p.turtleSha256) && portalDigest(p.sourceSha256) && portalDigest(p.csvwSha256) && count(p.bytes, SEMANTIC_REPLAY_LIMITS.rdfBytes)
    && count(p.triples, Number.MAX_SAFE_INTEGER) && text(p.methodVersion, 100);
  if (!proof(v.expected) || !object(v.expected) || !exact(v.expected, ['evidenceSha256', 'turtleSha256', 'bytes', 'triples', 'methodVersion', 'sourceSha256', 'csvwSha256', 'graphPolicy'])
    || !portalDigest(v.expected.evidenceSha256) || v.actual !== null && (!proof(v.actual) || !object(v.actual) || !exact(v.actual, ['revision', 'turtleSha256', 'bytes', 'triples', 'methodVersion', 'sourceSha256', 'csvwSha256', 'graphPolicyPassed']) || !portalDigest(v.actual.revision) || typeof v.actual.graphPolicyPassed !== 'boolean')) return false;
  if (v.originalSoftwareIdentitySha256 === null ? v.originalSoftwareMatches !== null : v.originalSoftwareMatches !== (v.originalSoftwareIdentitySha256 === v.replaySoftwareIdentitySha256)) return false;
  try { if (v.expected.graphPolicy !== null && JSON.stringify(normalizeCombinedGraphPolicy(v.expected.graphPolicy)) !== JSON.stringify(v.expected.graphPolicy)) return false; } catch { return false; }
  if (object(v.actual)) {
    if (v.checks.rdfBytes !== null && v.checks.rdfBytes !== (v.actual.turtleSha256 === v.expected.turtleSha256 && v.actual.bytes === v.expected.bytes)
      || v.checks.revision !== null && v.checks.revision !== (v.actual.revision === v.referenceRevision)
      || v.checks.generator !== null && v.checks.generator !== (v.actual.methodVersion === v.expected.methodVersion)
      || v.checks.triples !== null && v.checks.triples !== (v.actual.triples === v.expected.triples)
      || v.checks.sourceBindings !== null && v.checks.sourceBindings !== (v.actual.sourceSha256 === v.expected.sourceSha256 && v.actual.csvwSha256 === v.expected.csvwSha256)) return false;
  }
  if (v.status === 'failed' && v.error === null) return false;
  return v.status === 'failed' || v.actual !== null && v.error === null && v.sourceOwnership === 'released-after-settlement' && v.checks.restorationAfter && v.checks.softwareAfter
    && (v.policy !== 'recorded' || v.originalSoftwareMatches === true) && (v.status !== 'matched' || Object.values(v.checks).every(x => x === true) && object(v.actual) && v.actual.graphPolicyPassed === true);
}
