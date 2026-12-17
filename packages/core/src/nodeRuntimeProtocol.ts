import { portalChangeId, portalDigest } from './portalTargets.js';
export const NODE_RUNTIME_SCHEMA = 'sodpub-node-runtime-1' as const;
export const NODE_RUNTIME_LIMITS = { files: 200_000, directories: 100_000, links: 10_000, entries: 320_000, depth: 64, path: 768,
  fileBytes: 512 * 1024 * 1024, bytes: 16 * 1024 ** 3, manifestBytes: 32 * 1024 * 1024, receiptBytes: 2 * 1024 * 1024 } as const;
export type NodeRuntimeFile = { path: string; bytes: number; sha256: string; mode: number };
export type NodeRuntimeLink = { path: string; target: string; kind: 'file' | 'directory'; originalTextSha256: string };
export type NodeRuntimeTree = { directories: string[]; files: NodeRuntimeFile[]; links: NodeRuntimeLink[]; bytes: number; sha256: string };
export type NodeRuntimeContext = { node: string; abi: string; platform: string; arch: string; collectorMode: 'typescript-source' | 'compiled-js'; version: string };
export type NodeRuntimeBuild = { component: 'api' | 'worker' | 'frontend' | 'monitor'; identitySha256: string; sourceSha256: string; recordSha256: string };
export const NODE_RUNTIME_SCOPE = { project: 'checked-selected-component-builds-and-support-trees', dependencies: 'observed-installed-node-modules-in-selected-workspaces',
  interpreter: 'observed-current-exec-file-bytes', links: 'relocated-internal-canonical-targets-original-text-hash', hardlinks: 'independent-byte-copies',
  permissions: 'normal-file-rwx-only-private-directories', osLibraries: 'not-preserved', externalConfigurationAndData: 'not-collected', installedVsLock: 'not-attested',
  apiData: 'operator-selected-and-default-data-paths-excluded', loadedBytes: 'not-attested', signature: 'none', modulesInstalled: false, retainedCodeExecuted: false, servicesStarted: false } as const;
export type NodeRuntimePlan = { schemaVersion: 'sodpub-node-runtime-plan-1'; observedAt: string; revision: string; context: NodeRuntimeContext;
  sourceRevision: string; dataSelectionSha256: string; files: number; directories: number; links: number; bytes: number; builds: NodeRuntimeBuild[]; scope: typeof NODE_RUNTIME_SCOPE };
export type NodeRuntimeCapsule = { schemaVersion: typeof NODE_RUNTIME_SCHEMA; capsuleId: string; startedAt: string; finishedAt: string; actor: string; rationale: string;
  plan: NodeRuntimePlan; attemptSha256: string; tree: NodeRuntimeTree; scope: typeof NODE_RUNTIME_SCOPE };
export type NodeRuntimePrepared = { schemaVersion: 'sodpub-node-runtime-prepared-1'; preparationId: string; capsuleId: string; manifestSha256: string; attemptSha256: string;
  startedAt: string; finishedAt: string; actor: string; rationale: string; platform: string; arch: string; treeSha256: string;
  links: Array<{ path: string; target: string; kind: 'file' | 'directory'; representation: 'symlink' | 'junction'; textSha256: string }>;
  state: 'prepared-not-executed'; apiDataCollected: false; modulesInstalled: false; retainedCodeExecuted: false; servicesStarted: false };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const integer = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
export const nodeRuntimeText = (v: unknown, max = 2000): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 30 && Number.isFinite(Date.parse(v));
export const nodeRuntimePath = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= NODE_RUNTIME_LIMITS.path && !/[\\:\u0000-\u001f\u007f]/.test(v)
  && v.split('/').every(s => !!s && s !== '.' && s !== '..' && !/[. ]$/.test(s)) && (v === 'project' || v.startsWith('project/') || v === 'runtime' || v === 'runtime/node' || v === 'runtime/node.exe');
export const nodeRuntimeTreeContent = (tree: NodeRuntimeTree) => JSON.stringify({ directories: tree.directories, files: tree.files,
  links: tree.links.map(({ path, target, kind }) => ({ path, target, kind })), bytes: tree.bytes });
export const nodeRuntimeSourceContent = (tree: NodeRuntimeTree, context: NodeRuntimeContext, builds: NodeRuntimeBuild[]) => JSON.stringify({ treeSha256: tree.sha256, originalLinks: tree.links, context, builds });
export function nodeRuntimePlanContent(plan: NodeRuntimePlan) { const { observedAt: _at, revision: _revision, ...content } = plan; return JSON.stringify(content); }
const scope = (v: unknown) => object(v) && exact(v, Object.keys(NODE_RUNTIME_SCOPE)) && Object.entries(NODE_RUNTIME_SCOPE).every(([k, expected]) => v[k] === expected);
export function isNodeRuntimeTree(v: unknown): v is NodeRuntimeTree {
  if (!object(v) || !exact(v, ['directories', 'files', 'links', 'bytes', 'sha256']) || !Array.isArray(v.directories) || v.directories.length > NODE_RUNTIME_LIMITS.directories
    || !Array.isArray(v.files) || v.files.length < 1 || v.files.length > NODE_RUNTIME_LIMITS.files || !Array.isArray(v.links) || v.links.length > NODE_RUNTIME_LIMITS.links
    || !integer(v.bytes, NODE_RUNTIME_LIMITS.bytes) || !portalDigest(v.sha256)) return false;
  const kinds = new Map<string, 'file' | 'directory' | 'link'>(); let previous = '', bytes = 0;
  for (const d of v.directories) { if (!nodeRuntimePath(d) || d <= previous || kinds.has(d)) return false; previous = d; kinds.set(d, 'directory'); }
  previous = '';
  for (const f of v.files) {
    if (!object(f) || !exact(f, ['path', 'bytes', 'sha256', 'mode']) || !nodeRuntimePath(f.path) || f.path <= previous || kinds.has(f.path)
      || !integer(f.bytes, NODE_RUNTIME_LIMITS.fileBytes) || !integer(f.mode, 0o777) || !portalDigest(f.sha256)) return false;
    previous = f.path; bytes += f.bytes; kinds.set(f.path, 'file');
  }
  previous = '';
  for (const l of v.links) {
    if (!object(l) || !exact(l, ['path', 'target', 'kind', 'originalTextSha256']) || !nodeRuntimePath(l.path) || !l.path.startsWith('project/') || !nodeRuntimePath(l.target) || !l.target.startsWith('project/')
      || l.path <= previous || kinds.has(l.path) || !['file', 'directory'].includes(String(l.kind)) || !portalDigest(l.originalTextSha256)
      || l.path === l.target || l.path.startsWith(l.target + '/') || l.target.startsWith(l.path + '/')) return false;
    previous = l.path; kinds.set(l.path, 'link');
  }
  if (bytes !== v.bytes || kinds.get('project') !== 'directory' || kinds.get('runtime') !== 'directory' || kinds.get('project/package.json') !== 'file'
    || kinds.get('project/package-lock.json') !== 'file' || kinds.get('project/node_modules') !== 'directory'
    || !v.files.some(f => f.path === 'runtime/node' || f.path === 'runtime/node.exe')) return false;
  for (const p of kinds.keys()) { const slash = p.lastIndexOf('/'); if (slash >= 0 && kinds.get(p.slice(0, slash)) !== 'directory') return false; }
  return v.links.every(l => kinds.get(l.target) === l.kind);
}
export function isNodeRuntimePlan(v: unknown): v is NodeRuntimePlan {
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'revision', 'context', 'sourceRevision', 'dataSelectionSha256', 'files', 'directories', 'links', 'bytes', 'builds', 'scope'])
    || v.schemaVersion !== 'sodpub-node-runtime-plan-1' || !date(v.observedAt) || !portalDigest(v.revision) || !portalDigest(v.sourceRevision) || !portalDigest(v.dataSelectionSha256)
    || !integer(v.files, NODE_RUNTIME_LIMITS.files) || !integer(v.directories, NODE_RUNTIME_LIMITS.directories) || !integer(v.links, NODE_RUNTIME_LIMITS.links) || !integer(v.bytes, NODE_RUNTIME_LIMITS.bytes)
    || !object(v.context) || !exact(v.context, ['node', 'abi', 'platform', 'arch', 'collectorMode', 'version']) || !/^v\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(String(v.context.node))
    || !nodeRuntimeText(v.context.abi, 40) || !nodeRuntimeText(v.context.platform, 40) || !nodeRuntimeText(v.context.arch, 40) || !nodeRuntimeText(v.context.version, 40)
    || !['typescript-source', 'compiled-js'].includes(String(v.context.collectorMode)) || !scope(v.scope) || !Array.isArray(v.builds) || v.builds.length < 1 || v.builds.length > 4) return false;
  const components = ['api', 'worker', 'frontend', 'monitor'];
  const selected = v.builds.map(b => object(b) ? b.component : null);
  return selected.every((c, i) => typeof c === 'string' && components.includes(c) && (i === 0 || components.indexOf(String(selected[i - 1])) < components.indexOf(c))) && v.builds.every(b => object(b)
    && exact(b, ['component', 'identitySha256', 'sourceSha256', 'recordSha256']) && [b.identitySha256, b.sourceSha256, b.recordSha256].every(portalDigest))
    && new Set(v.builds.map(b => b.sourceSha256)).size === 1;
}
export function isNodeRuntimeCapsule(v: unknown): v is NodeRuntimeCapsule {
  const platform = object(v) && object(v.plan) && object(v.plan.context) ? v.plan.context.platform : null;
  return object(v) && exact(v, ['schemaVersion', 'capsuleId', 'startedAt', 'finishedAt', 'actor', 'rationale', 'plan', 'attemptSha256', 'tree', 'scope']) && v.schemaVersion === NODE_RUNTIME_SCHEMA
    && portalChangeId(v.capsuleId) && date(v.startedAt) && date(v.finishedAt) && nodeRuntimeText(v.actor, 200) && nodeRuntimeText(v.rationale) && portalDigest(v.attemptSha256)
    && isNodeRuntimePlan(v.plan) && isNodeRuntimeTree(v.tree) && scope(v.scope) && v.plan.files === v.tree.files.length && v.plan.directories === v.tree.directories.length
    && v.plan.links === v.tree.links.length && v.plan.bytes === v.tree.bytes && v.tree.files.filter(f => f.path.startsWith('runtime/')).length === 1
    && v.tree.files.some(f => f.path === (platform === 'win32' ? 'runtime/node.exe' : 'runtime/node'));
}
export function isNodeRuntimePrepared(v: unknown): v is NodeRuntimePrepared {
  if (!object(v) || !exact(v, ['schemaVersion', 'preparationId', 'capsuleId', 'manifestSha256', 'attemptSha256', 'startedAt', 'finishedAt', 'actor', 'rationale', 'platform', 'arch', 'treeSha256',
    'links', 'state', 'apiDataCollected', 'modulesInstalled', 'retainedCodeExecuted', 'servicesStarted']) || v.schemaVersion !== 'sodpub-node-runtime-prepared-1'
    || !portalChangeId(v.preparationId) || !portalChangeId(v.capsuleId) || ![v.manifestSha256, v.attemptSha256, v.treeSha256].every(portalDigest) || !date(v.startedAt) || !date(v.finishedAt)
    || !nodeRuntimeText(v.actor, 200) || !nodeRuntimeText(v.rationale) || !nodeRuntimeText(v.platform, 40) || !nodeRuntimeText(v.arch, 40)
    || v.state !== 'prepared-not-executed' || [v.apiDataCollected, v.modulesInstalled, v.retainedCodeExecuted, v.servicesStarted].some(x => x !== false)
    || !Array.isArray(v.links) || v.links.length > NODE_RUNTIME_LIMITS.links) return false;
  return v.links.every(l => object(l) && exact(l, ['path', 'target', 'kind', 'representation', 'textSha256']) && nodeRuntimePath(l.path) && nodeRuntimePath(l.target)
    && ['file', 'directory'].includes(String(l.kind)) && ['symlink', 'junction'].includes(String(l.representation)) && portalDigest(l.textSha256)) && new Set(v.links.map(l => l.path)).size === v.links.length;
}
