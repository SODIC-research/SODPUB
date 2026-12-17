import {EVIDENCE_REQUIRED_ARTIFACT_PATHS} from './evidenceArtifactPaths.js';
import {isEvidenceProfile,type EvidenceProfileId} from './evidenceProfile.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstat, readdir } from 'node:fs/promises';
import { checkpointDigest as digest, checkpointDirectory, checkpointFileProof, readCheckpointBytes } from './pipeline/checkpointFiles.js';
import { writeArtifactFile } from './pipeline/artifactWrites.js';
import { ensureDir, safeJsonWrite } from './fs.js';
import type { PipelineArtifactContext } from './pipeline.js';
import type { ChangeSuggestion, ReviewDecision } from './types.js';
import { applyReviewDecisions } from './pipeline/review.js';
import { CSV_REVIEW_LIMITS } from './csvReviewWorkspace.js';

export const REVIEWED_REPLAY_SCHEMA = 'sodpub-reviewed-replay-1' as const;
export const REVIEWED_REPLAY_LIMITS = { manifest: CSV_REVIEW_LIMITS.submissionBytes, proposals: CSV_REVIEW_LIMITS.sourceBytes, csv: CSV_REVIEW_LIMITS.csvBytes,
  software: 24 * 1024 * 1024, softwareFile: 4 * 1024 * 1024, softwareBytes: 16 * 1024 * 1024, modules: 2048, suggestions: CSV_REVIEW_LIMITS.suggestions } as const;
const manifestPath = 'reproducibility/reviewed-replay.json', softwarePath = 'reproducibility/software-snapshot.json';
type Proof = { bytes: number; sha256: string };
type Runtime = { node: string; platform: string; arch: string; timezone: string; locale: string; dependencies: 'lockfile-only-not-installed-bytes' };
type SoftwareFile = Proof & { path: string; base64: string };
type Software = { schemaVersion: 'sodpub-replay-software-1'; runtime: Runtime; identitySha256: string; files: SoftwareFile[] };
export type ReviewedReplay = {
  schemaVersion: typeof REVIEWED_REPLAY_SCHEMA; evidenceProfile?:EvidenceProfileId; jobId: string; title: string; description: string;
  delimiter: string; dialectSelection: 'automatic' | 'explicit'; reviewMode: 'automatic' | 'human-review' | 'unspecified'; decisions: ReviewDecision[] | null;
  source: Proof; proposals: Proof; expectedCsv: Proof; reviewedSuggestionsSha256: string;
  software: Proof & { identitySha256: string; runtime: Runtime };
  scope: 'initial-csv-review-only'; expectedComparison: 'improved-csv-and-reviewed-suggestions';
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= REVIEWED_REPLAY_LIMITS.manifest;
const jobIdentifier = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 160 && !/[\x00-\x1f\x7f]/.test(v);
function proof(v: unknown, maximum: number): v is Proof { return object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= maximum && hash(v.sha256); }
function runtime(v: unknown): v is Runtime { return object(v) && exact(v, ['node', 'platform', 'arch', 'timezone', 'locale', 'dependencies']) && typeof v.node === 'string' && /^v\d+\.\d+\.\d+$/.test(v.node)
  && typeof v.platform === 'string' && /^[a-z0-9_]{1,32}$/.test(v.platform) && typeof v.arch === 'string' && /^[a-z0-9_]{1,32}$/.test(v.arch)
  && typeof v.timezone === 'string' && /^[A-Za-z0-9_+\/-]{1,128}$/.test(v.timezone) && typeof v.locale === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v.locale)
  && v.dependencies === 'lockfile-only-not-installed-bytes'; }
const currentRuntime = (): Runtime => ({ node: process.version, platform: process.platform, arch: process.arch,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, locale: Intl.DateTimeFormat().resolvedOptions().locale, dependencies: 'lockfile-only-not-installed-bytes' });
const sameProof = (a: Proof, b: Proof) => a.bytes === b.bytes && a.sha256 === b.sha256;
function parse(bytes: Uint8Array): unknown { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
function proposals(value: unknown): value is ChangeSuggestion[] {
  if (!Array.isArray(value) || value.length > REVIEWED_REPLAY_LIMITS.suggestions) return false;
  const ids = new Set<string>();
  return value.every(v => {
    if (!object(v) || Object.keys(v).some(k => !['id', 'rowIndex', 'column', 'columnIndex', 'columnTitle', 'oldValue', 'newValue', 'rule', 'rules', 'confidence', 'accepted', 'rationale'].includes(k))
      || typeof v.id !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(v.id) || ids.has(v.id)
      || !(v.rowIndex === null || Number.isSafeInteger(v.rowIndex) && Number(v.rowIndex) >= 0) || ![v.column, v.oldValue, v.newValue, v.rule].every(text)
      || typeof v.accepted !== 'boolean' || typeof v.confidence !== 'number' || !Number.isFinite(v.confidence) || v.confidence < 0 || v.confidence > 1
      || v.columnIndex !== undefined && (!Number.isSafeInteger(v.columnIndex) || Number(v.columnIndex) < 0)
      || v.columnTitle !== undefined && !text(v.columnTitle) || v.rationale !== undefined && !text(v.rationale)
      || v.rules !== undefined && (!Array.isArray(v.rules) || v.rules.length > 100 || !v.rules.every(text))) return false;
    ids.add(v.id); return true;
  });
}
function decisions(value: unknown, input: ChangeSuggestion[]): value is ReviewDecision[] | null {
  if (value === null) return true;
  if (!Array.isArray(value) || value.length > input.length) return false;
  const known = new Map(input.map(v => [v.id, v])), seen = new Set<string>();
  return value.every(v => {
    if (!object(v) || Object.keys(v).some(k => !['suggestionId', 'accepted', 'newValue', 'rationale'].includes(k)) || typeof v.suggestionId !== 'string'
      || !known.has(v.suggestionId) || seen.has(v.suggestionId) || typeof v.accepted !== 'boolean' || v.newValue !== undefined && !text(v.newValue) || v.rationale !== undefined && !text(v.rationale)) return false;
    if (v.accepted && v.newValue !== undefined && v.newValue !== known.get(v.suggestionId)!.newValue && !(typeof v.rationale === 'string' && v.rationale.trim())) return false;
    seen.add(v.suggestionId); return true;
  });
}
export async function replayPackageFile(root: string, relative: string) {
  await checkpointDirectory(root);
  if (!relative || relative.includes('\\') || relative.split('/').some(p => !p || p === '.' || p === '..')) throw new Error('Unsafe replay path');
  let current = root;
  for (const part of relative.split('/').slice(0, -1)) { current = path.join(current, part); await checkpointDirectory(current); }
  return path.join(root, ...relative.split('/'));
}
const softwareIdentity = (value: Pick<Software, 'runtime' | 'files'>) => digest(JSON.stringify([value.runtime, value.files.map(({ path, bytes, sha256 }) => [path, bytes, sha256])]));
const softwareFilesIdentity = (value: Pick<Software, 'files'>) => digest(JSON.stringify(value.files.map(({ path, bytes, sha256 }) => [path, bytes, sha256])));
async function softwareSources() {
  if (!import.meta.url.endsWith('.js')) throw new Error('Build core JavaScript before capturing replay software');
  const core = fileURLToPath(new URL('../', import.meta.url)), compiled = fileURLToPath(new URL('./', import.meta.url));
  const found: Array<{ path: string; file: string }> = [];
  let visited = 0, directories = 0;
  async function visit(directory: string, relative: string) {
    if (++directories > 256 || relative.split('/').length > 16) throw new Error('Replay software directory limit exceeded');
    await checkpointDirectory(directory);
    const names = await readdir(directory, { withFileTypes: true });
    visited += names.length; if (visited > 8192) throw new Error('Replay software entry limit exceeded');
    for (const entry of names) {
      if (entry.isSymbolicLink()) throw new Error('Replay software tree contains a link');
      const rel = relative + entry.name, file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file, rel + '/');
      else if (entry.isFile() && entry.name.endsWith('.js')) found.push({ path: 'core/' + rel, file });
      if (found.length > REVIEWED_REPLAY_LIMITS.modules) throw new Error('Replay software module limit exceeded');
    }
  }
  await visit(compiled, '');
  found.push({ path: 'core-package.json', file: path.join(core, 'package.json') },
    { path: 'package.json', file: path.resolve(core, '../../package.json') }, { path: 'package-lock.json', file: path.resolve(core, '../../package-lock.json') },
    { path: 'LICENSE', file: path.resolve(core, '../../LICENSE') }, { path: 'NOTICE', file: path.resolve(core, '../../NOTICE') });
  return found.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
export async function captureReplaySoftware(checkpoint?: () => void | Promise<void>): Promise<Software> {
  const entries = await softwareSources(), files: SoftwareFile[] = []; let total = 0;
  for (const [index, entry] of entries.entries()) {
    if (index % 32 === 0) await checkpoint?.(); const bytes = await readCheckpointBytes(entry.file, REVIEWED_REPLAY_LIMITS.softwareFile); total += bytes.length;
    if (total > REVIEWED_REPLAY_LIMITS.softwareBytes) throw new Error('Replay software byte limit exceeded');
    files.push({ path: entry.path, bytes: bytes.length, sha256: digest(bytes), base64: bytes.toString('base64') });
  }
  const after = await softwareSources();
  if (JSON.stringify(entries) !== JSON.stringify(after)) throw new Error('Replay software inventory changed');
  for (const [index, entry] of entries.entries()) { if (index % 32 === 0) await checkpoint?.(); if (!sameProof(files[index], await checkpointFileProof(entry.file, REVIEWED_REPLAY_LIMITS.softwareFile))) throw new Error('Replay software changed during capture'); }
  if (JSON.stringify(entries) !== JSON.stringify(await softwareSources())) throw new Error('Replay software inventory changed during verification');
  await checkpoint?.();
  const observedRuntime = currentRuntime();
  if (!runtime(observedRuntime)) throw new Error('Unsupported replay runtime observation');
  const value = { schemaVersion: 'sodpub-replay-software-1' as const, runtime: observedRuntime, files };
  return { ...value, identitySha256: softwareIdentity(value) };
}
function checkedSoftware(value: unknown): Software {
  if (!object(value) || !exact(value, ['schemaVersion', 'runtime', 'identitySha256', 'files']) || value.schemaVersion !== 'sodpub-replay-software-1' || !runtime(value.runtime)
    || !hash(value.identitySha256) || !Array.isArray(value.files) || value.files.length < 6 || value.files.length > REVIEWED_REPLAY_LIMITS.modules + 5) throw new Error('Invalid replay software snapshot');
  let total = 0, previous = ''; const required = new Set(['package.json', 'package-lock.json', 'core-package.json', 'LICENSE', 'NOTICE']);
  for (const file of value.files) {
    if (!object(file) || !exact(file, ['path', 'bytes', 'sha256', 'base64']) || typeof file.path !== 'string' || file.path <= previous || file.path.length > 256
      || !(required.has(file.path) || /^core\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.js$/.test(file.path))
      || !Number.isSafeInteger(file.bytes) || Number(file.bytes) < 0 || Number(file.bytes) > REVIEWED_REPLAY_LIMITS.softwareFile || !hash(file.sha256) || typeof file.base64 !== 'string') throw new Error('Invalid replay software file');
    const bytes = Buffer.from(file.base64, 'base64');
    if (bytes.toString('base64') !== file.base64 || bytes.length !== file.bytes || digest(bytes) !== file.sha256) throw new Error('Replay software bytes disagree with their inventory');
    total += bytes.length; if (total > REVIEWED_REPLAY_LIMITS.softwareBytes) throw new Error('Replay software exceeds byte limit');
    required.delete(file.path); previous = file.path;
  }
  const result = value as unknown as Software;
  if (required.size || result.identitySha256 !== softwareIdentity(result)) throw new Error('Replay software identity disagrees');
  return result;
}
/** Preserve observations of compiled core and lock files, never environment variables
 * or installed dependency bytes. Embedded code is not executed by the replay CLI. */
export async function writeReviewedReplay(context: Pick<PipelineArtifactContext, 'input' | 'reviewedSuggestions'>) {
  const { input, reviewedSuggestions } = context, limits = REVIEWED_REPLAY_LIMITS;
  const source = await checkpointFileProof(input.originalCsvPath, limits.csv), expectedCsv = await checkpointFileProof(input.improvedCsvPath, limits.csv);
  const raw = await readCheckpointBytes(path.join(input.provenanceDir, 'suggestions.json'), limits.proposals), suggestions = parse(raw);
  if (!proposals(suggestions) || !decisions(input.decisions, suggestions) || !proposals(reviewedSuggestions)) throw new Error('Cannot bind replay to invalid proposals/decisions');
  const dialect = parse(await readCheckpointBytes(path.join(input.provenanceDir, 'csv-dialect.json'), 4096));
  if (!object(dialect) || dialect.schemaVersion !== 'sodpub-csv-dialect-1' || typeof dialect.delimiter !== 'string' || ![';', ',', '\t', '|'].includes(dialect.delimiter)
    || dialect.selection !== 'automatic' && dialect.selection !== 'explicit') throw new Error('Cannot bind replay CSV dialect');
  const reviewedHash = digest(JSON.stringify(reviewedSuggestions));
  if (digest(JSON.stringify(applyReviewDecisions(suggestions, input.decisions))) !== reviewedHash) throw new Error('Replay review differs from its current proposal source');
  const software = checkedSoftware(await captureReplaySoftware(input.onCheckpoint)), softwareBytes = Buffer.from(JSON.stringify(software, null, 2));
  if (softwareBytes.length > limits.software) throw new Error('Replay software output limit exceeded');
  await ensureDir(path.join(input.jobDir, 'reproducibility'));
  await writeArtifactFile(path.join(input.jobDir, softwarePath), softwareBytes);
  const manifest: ReviewedReplay = { ...(input.evidenceProfile===undefined?{}:{evidenceProfile:input.evidenceProfile}), schemaVersion: REVIEWED_REPLAY_SCHEMA, jobId: input.jobId, title: input.title, description: input.description,
    delimiter: dialect.delimiter, dialectSelection: dialect.selection, reviewMode: input.reviewMode ?? 'unspecified', decisions: input.decisions,
    source, proposals: { bytes: raw.length, sha256: digest(raw) }, expectedCsv, reviewedSuggestionsSha256: reviewedHash,
    software: { bytes: softwareBytes.length, sha256: digest(softwareBytes), identitySha256: software.identitySha256, runtime: software.runtime },
    scope: 'initial-csv-review-only', expectedComparison: 'improved-csv-and-reviewed-suggestions' };
  if (!jobIdentifier(manifest.jobId) || !text(manifest.title) || !text(manifest.description)) throw new Error('Unsupported replay input metadata');
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2));
  if (manifestBytes.length > limits.manifest) throw new Error('Replay manifest byte limit exceeded');
  await safeJsonWrite(path.join(input.jobDir, manifestPath), manifest);
  await writeArtifactFile(path.join(input.jobDir, 'reproducibility/reviewed-replay.sha256'), digest(manifestBytes) + '  reviewed-replay.json\n');
}
export async function inspectReviewedReplay(packageRoot: string) {
  const root = path.resolve(packageRoot), limits = REVIEWED_REPLAY_LIMITS;
  const raw = await readCheckpointBytes(await replayPackageFile(root, manifestPath), limits.manifest), value = parse(raw);
  if (!object(value) || !exact(value, ['schemaVersion', 'jobId', 'title', 'description', 'delimiter', 'dialectSelection', 'reviewMode', 'decisions', 'source', 'proposals', 'expectedCsv', 'reviewedSuggestionsSha256', 'software', 'scope', 'expectedComparison',...(value.evidenceProfile===undefined?[]:['evidenceProfile'])])
    || (value.evidenceProfile!==undefined&&!isEvidenceProfile(value.evidenceProfile)) || value.schemaVersion !== REVIEWED_REPLAY_SCHEMA || !jobIdentifier(value.jobId) || !text(value.title) || !text(value.description) || typeof value.delimiter !== 'string' || ![';', ',', '\t', '|'].includes(value.delimiter)
    || !['automatic', 'explicit'].includes(String(value.dialectSelection)) || !['automatic', 'human-review', 'unspecified'].includes(String(value.reviewMode)) || !proof(value.source, limits.csv) || !proof(value.expectedCsv, limits.csv) || !proof(value.proposals, limits.proposals)
    || !hash(value.reviewedSuggestionsSha256) || value.scope !== 'initial-csv-review-only' || value.expectedComparison !== 'improved-csv-and-reviewed-suggestions'
    || !object(value.software) || !exact(value.software, ['bytes', 'sha256', 'identitySha256', 'runtime']) || !proof({ bytes: value.software.bytes, sha256: value.software.sha256 }, limits.software)
    || !runtime(value.software.runtime) || !hash(value.software.identitySha256)) throw new Error('Invalid reviewed replay manifest');
  const manifest = value as unknown as ReviewedReplay;
  const original = await replayPackageFile(root, EVIDENCE_REQUIRED_ARTIFACT_PATHS.originalCsv), improved = await replayPackageFile(root, EVIDENCE_REQUIRED_ARTIFACT_PATHS.improvedCsv);
  if (!sameProof(manifest.source, await checkpointFileProof(original, limits.csv)) || !sameProof(manifest.expectedCsv, await checkpointFileProof(improved, limits.csv))) throw new Error('Retained CSV differs from the replay binding');
  const suggestionBytes = await readCheckpointBytes(await replayPackageFile(root, 'provenance/suggestions.json'), limits.proposals), suggestions = parse(suggestionBytes);
  if (!sameProof(manifest.proposals, { bytes: suggestionBytes.length, sha256: digest(suggestionBytes) }) || !proposals(suggestions) || !decisions(manifest.decisions, suggestions)) throw new Error('Replay proposals/decisions disagree');
  if (digest(JSON.stringify(applyReviewDecisions(suggestions, manifest.decisions))) !== manifest.reviewedSuggestionsSha256) throw new Error('Retained review outcome differs from its bound proposals and decisions');
  const softwareBytes = await readCheckpointBytes(await replayPackageFile(root, softwarePath), limits.software);
  if (!sameProof(manifest.software, { bytes: softwareBytes.length, sha256: digest(softwareBytes) })) throw new Error('Preserved replay software checksum differs');
  const software = checkedSoftware(parse(softwareBytes)), current = await captureReplaySoftware();
  if (software.identitySha256 !== manifest.software.identitySha256 || JSON.stringify(software.runtime) !== JSON.stringify(manifest.software.runtime)) throw new Error('Replay software binding differs');
  return { root, manifest, manifestSha256: digest(raw), softwareMatches: current.identitySha256 === software.identitySha256,
    softwareFilesMatch: softwareFilesIdentity(current) === softwareFilesIdentity(software), runtimeMatches: JSON.stringify(current.runtime) === JSON.stringify(software.runtime),
    currentRuntime: current.runtime, currentSoftwareSha256: current.identitySha256, proposalCount: suggestions.length };
}

/** Offline replay must not enter live API stores, code trees or symlink paths. */
export async function assertReplayOfflinePath(directory: string) {
  let current = path.resolve(directory);
  for (;;) {
    const info = await lstat(current); if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Replay requires regular directory ancestors');
    try { await lstat(path.join(current, '.api-owner.json')); throw new Error('Stop the API or use a separate extracted package before replay'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    const parent = path.dirname(current); if (parent === current) break; current = parent;
  }
}
