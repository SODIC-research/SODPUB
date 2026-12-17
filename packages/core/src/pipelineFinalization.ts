import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, open, readdir, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { retryAtomicReplacement, withJsonFileAccess, writeAtomicJson } from './atomicJson.js';
import { safeJsonWrite, zipDirectory } from './fs.js';
import { inspectCompletionSteps } from './stagedCompletion.js';
import { inspectWriterCheckpoints } from './writerCheckpoints.js';
import { FINALIZATION_PROTOCOL, FINALIZATION_LIMITS as limits, type FinalizationObservation } from './finalizationProtocol.js';
import { checkpointDigest as digest, checkpointMissing as missing, checkpointDirectory as directory, checkpointRegular as regular, checkpointFileProof as proof, readCheckpointBytes as bytes } from './pipeline/checkpointFiles.js';
import type { CompletionPipelineInput, CompletionPipelineResult, PipelineExecutionContext } from './pipeline.js';

type Input = CompletionPipelineInput & { executionContext: PipelineExecutionContext };
type Result = Omit<CompletionPipelineResult, 'packagePath'>;
type FileProof = { bytes: number; sha256: string };
type Inventory = { directories: string[]; files: Array<FileProof & { path: string }>; totalBytes: number };
type Producer = { coordinator: 'local' | 'zeebe'; attempt: number | null; intentEpoch: string | null };
type GenerationBody = { bindingSha256: string; completionHeadSha256: string; writerHeadSha256?: string; inventory: Inventory; result: FileProof; producer: Producer; committedAt: string };
type Generation = GenerationBody & { sha256: string };
type PackageBody = { generationSha256: string; archive: FileProof; checksums: FileProof; producer: Producer; committedAt: string };
type Package = PackageBody & { sha256: string };
type Journal = { schemaVersion: typeof FINALIZATION_PROTOCOL; bindingSha256: string; generation?: Generation; package?: Package };
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const checksumTemporary = (name: string) => /^checksums-sha256\.txt\.[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name);
const json = (raw: Buffer) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const producer = (input: Input): Producer => ({ coordinator: input.executionContext.coordinator, attempt: input.executionContext.attempt ?? null, intentEpoch: input.executionContext.intentEpoch ?? null });
function validProducer(value: Producer, input: Input) {
  return value && value.coordinator === input.executionContext.coordinator && (value.attempt === null || Number.isSafeInteger(value.attempt) && value.attempt >= 0)
    && (value.intentEpoch === null || hash(value.intentEpoch));
}
function validProof(value: FileProof, maximum: number) { return value && hash(value.sha256) && Number.isSafeInteger(value.bytes) && value.bytes >= 0 && value.bytes <= maximum; }
async function scan(root: string, checkpoint?: () => void | Promise<void>): Promise<Inventory> {
  const directories: string[] = [], files: Inventory['files'] = []; let totalBytes = 0;
  const visit = async (current: string, relative: string) => {
    const before = await lstat(current); await directory(current);
    const names = (await readdir(current)).sort();
    for (const name of names) {
      if (!name || /[\x00-\x1f\x7f\\/]/.test(name) || name === '.' || name === '..') throw new Error('Unsupported finalization artifact name');
      const next = relative ? `${relative}/${name}` : name, file = path.join(current, name), stat = await lstat(file);
      if (next.length > limits.pathLength || stat.isSymbolicLink()) throw new Error('Unsafe finalization artifact path');
      if (stat.isDirectory()) {
        if (directories.length >= limits.directories) throw new Error('Finalization directory limit exceeded');
        directories.push(next); await visit(file, next);
      } else {
        if (!stat.isFile()) throw new Error('Unsupported finalization artifact type');
        if (!relative && (name === 'checksums-sha256.txt' || checksumTemporary(name))) continue;
        if (files.length >= limits.files) throw new Error('Finalization file limit exceeded');
        if (files.length % 32 === 0) await checkpoint?.();
        const actual = await proof(file, limits.fileBytes); totalBytes += actual.bytes;
        if (totalBytes > limits.totalBytes) throw new Error('Finalization total byte limit exceeded');
        files.push({ path: next, ...actual });
      }
    }
    const after = await lstat(current);
    if (before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs || !same(names, (await readdir(current)).sort())) throw new Error('Finalization directory changed while reading');
  };
  await visit(root, ''); directories.sort(); files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { directories, files, totalBytes };
}
async function writeJson(file: string, value: unknown, maximum: number) {
  if (Buffer.byteLength(JSON.stringify(value, null, 2)) > maximum) throw new Error('Finalization JSON exceeds byte limit');
  const existing = await lstat(file).catch(error => { if (missing(error)) return null; throw error; });
  if (existing && (!existing.isFile() || existing.isSymbolicLink())) throw new Error('Unsafe finalization destination');
  await writeAtomicJson(file, value);
}
async function atomicFile(file: string, produce: (temporary: string) => Promise<void>) {
  const existing = await lstat(file).catch(error => { if (missing(error)) return null; throw error; });
  if (existing && (!existing.isFile() || existing.isSymbolicLink())) throw new Error('Unsafe finalization file destination');
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await produce(temporary);
    await withJsonFileAccess(file, () => retryAtomicReplacement(() => rename(temporary, file)));
  } finally { await unlink(temporary).catch(error => { if (!missing(error)) throw error; }); }
}
async function writeChecksums(file: string, inventory: Inventory) {
  // Preserve the existing checksum format and its exclusion of nested ZIPs.
  const content = inventory.files.filter(item => !item.path.endsWith('.zip')).map(item => `${item.sha256}  ${item.path}`).join('\n') + '\n';
  await atomicFile(file, async temporary => {
    const handle = await open(temporary, 'wx', 0o600);
    try { await handle.writeFile(content, 'utf8'); await handle.sync(); } finally { await handle.close(); }
  });
}
async function preserveArchive(source: string, destination: string, expected: FileProof) {
  await atomicFile(destination, async temporary => {
    await copyFile(source, temporary, constants.COPYFILE_EXCL);
    const handle = await open(temporary, 'r+');
    try { await handle.sync(); } finally { await handle.close(); }
    if (!same(await proof(temporary, limits.fileBytes), expected)) throw new Error('Initial archive changed while preserving');
  });
}
async function load(input: Input, verifyWorkingFiles: boolean) {
  if (input.finalizationProtocol !== FINALIZATION_PROTOCOL) throw new Error('Managed finalization protocol required');
  const completion = await inspectCompletionSteps(input, { verifyWorkingFiles });
  const jobDir = await directory(input.jobDir), parent = await directory(path.dirname(jobDir));
  if (path.basename(jobDir) !== 'sodpub-output' || path.basename(parent) !== input.jobId || path.basename(input.packagePath) !== 'sodpub-output.zip'
    || await directory(path.dirname(input.packagePath)) !== parent) throw new Error('Finalization paths differ from job layout');
  const root = path.join(parent, 'finalization'), stateFile = path.join(root, 'state.json'), resultFile = path.join(root, 'result.json'), archiveFile = path.join(root, 'initial-package.zip');
  const writerFiles = await lstat(path.join(parent, 'writer-stages')).then(() => true).catch(error => { if (missing(error)) return false; throw error; });
  if (writerFiles && !input.writerProtocol) throw new Error('Managed writer outputs cannot be treated as legacy finalization');
  if (input.writerProtocol && !completion.complete && (writerFiles || input.writerAnchor)) throw new Error('Writer outputs require complete sealed computation');
  const writers = input.writerProtocol && completion.complete ? await inspectWriterCheckpoints(input, { verifyWorkingFiles }) : null;
  const bindingSha256 = digest(JSON.stringify([FINALIZATION_PROTOCOL, completion.bindingSha256]));
  let hasState = false, state: Journal = { schemaVersion: FINALIZATION_PROTOCOL, bindingSha256 };
  const exists = await lstat(root).then(() => true).catch(error => { if (missing(error)) return false; throw error; });
  if (exists) {
    await directory(root);
    try { state = json(await bytes(stateFile, limits.journalBytes)); hasState = true; }
    catch (error) {
      if (!missing(error)) throw error;
      if ((await readdir(root)).some(name => !/^state\.json\.[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name))) throw new Error('Finalization journal missing beside retained outputs');
    }
  }
  if (!state || Object.keys(state).some(key => !['schemaVersion', 'bindingSha256', 'generation', 'package'].includes(key))
    || state.schemaVersion !== FINALIZATION_PROTOCOL || state.bindingSha256 !== bindingSha256
    || Object.hasOwn(state, 'generation') && (!state.generation || typeof state.generation !== 'object' || Array.isArray(state.generation))
    || Object.hasOwn(state, 'package') && (!state.package || typeof state.package !== 'object' || Array.isArray(state.package))
    || state.package && !state.generation) throw new Error('Invalid finalization journal or changed binding');
  const generation = state.generation, packaged = state.package, anchor = input.finalizationAnchor;
  if (anchor && (anchor.bindingSha256 !== bindingSha256 || anchor.generationSha256 && anchor.generationSha256 !== generation?.sha256
    || anchor.packageReceiptSha256 && anchor.packageReceiptSha256 !== packaged?.sha256 || anchor.phase === 'generated' && !generation || anchor.phase === 'packaged' && !packaged)) throw new Error('Finalization differs from retained execution anchor');
  if (generation) {
    const { sha256, ...body } = generation, inventory = generation.inventory;
    if (!hash(sha256) || digest(JSON.stringify(body)) !== sha256 || generation.bindingSha256 !== bindingSha256 || !completion.complete
      || generation.completionHeadSha256 !== completion.headSha256 || !time(generation.committedAt) || !validProducer(generation.producer, input)
      || (input.writerProtocol ? !writers?.complete || generation.writerHeadSha256 !== writers.headSha256 : generation.writerHeadSha256 !== undefined)
      || !validProof(generation.result, limits.resultBytes) || !inventory || !Array.isArray(inventory.files) || !inventory.files.length || inventory.files.length > limits.files
      || !Array.isArray(inventory.directories) || inventory.directories.length > limits.directories || !Number.isSafeInteger(inventory.totalBytes)
      || inventory.totalBytes < 0 || inventory.totalBytes > limits.totalBytes) throw new Error('Invalid generation receipt');
    let total = 0;
    for (const [index, file] of inventory.files.entries()) {
      if (!validProof(file, limits.fileBytes) || typeof file.path !== 'string' || file.path.length > limits.pathLength || /[\x00-\x1f\x7f\\]/.test(file.path)
        || file.path.split('/').some(part => !part || part === '.' || part === '..') || index > 0 && inventory.files[index - 1].path >= file.path) throw new Error('Invalid generation inventory');
      total += file.bytes;
    }
    if (total !== inventory.totalBytes || inventory.directories.some((name, index) => typeof name !== 'string' || name.length > limits.pathLength || /[\x00-\x1f\x7f\\]/.test(name)
      || name.split('/').some(part => !part || part === '.' || part === '..') || index > 0 && inventory.directories[index - 1] >= name)) throw new Error('Invalid generation inventory totals');
    if (!same(await proof(resultFile, limits.resultBytes), generation.result)) throw new Error('Sealed completion result changed');
    if (verifyWorkingFiles && !same(await scan(jobDir), inventory)) throw new Error('Committed generated files changed; exact restoration or a new job is required');
  } else if (exists && await lstat(archiveFile).then(() => true).catch(error => { if (missing(error)) return false; throw error; })) throw new Error('Initial archive exists without committed generation');
  if (packaged) {
    const { sha256, ...body } = packaged;
    if (!hash(sha256) || digest(JSON.stringify(body)) !== sha256 || packaged.generationSha256 !== generation!.sha256 || !time(packaged.committedAt)
      || !validProducer(packaged.producer, input) || !validProof(packaged.archive, limits.fileBytes) || packaged.archive.bytes === 0 || !validProof(packaged.checksums, limits.journalBytes)) throw new Error('Invalid initial package receipt');
    if (!same(await proof(archiveFile, limits.fileBytes), packaged.archive)) throw new Error('Retained initial archive changed');
    if (verifyWorkingFiles && (!same(await proof(input.packagePath, limits.fileBytes), packaged.archive)
      || !same(await proof(path.join(jobDir, 'checksums-sha256.txt'), limits.journalBytes), packaged.checksums))) throw new Error('Unfinished initial package changed');
  }
  return { input, jobDir, root, stateFile, resultFile, archiveFile, bindingSha256, state, hasState, verifyWorkingFiles };
}
type Loaded = Awaited<ReturnType<typeof load>>;
function observation(loaded: Loaded): FinalizationObservation {
  const { input, state } = loaded, generation = state.generation, packaged = state.package;
  return { schemaVersion: 'sodpub-finalization-observation-1', methodVersion: FINALIZATION_PROTOCOL, jobId: input.jobId,
    sourceSha256: input.executionContext.sourceSha256, implementation: input.executionContext.implementation, submissionSha256: input.executionContext.submissionSha256!,
    bindingSha256: loaded.bindingSha256, phase: packaged ? 'packaged' : generation ? 'generated' : 'pending', completionHeadSha256: generation?.completionHeadSha256 ?? null,
    generationSha256: generation?.sha256 ?? null, packageReceiptSha256: packaged?.sha256 ?? null, outputFilesVerified: generation?.inventory.files.length ?? 0,
    outputBytes: generation?.inventory.totalBytes ?? 0, workingFilesVerified: loaded.verifyWorkingFiles, initialArchiveSha256: packaged?.archive.sha256 ?? null,
    initialArchiveBytes: packaged?.archive.bytes ?? null, initialArchiveVerified: Boolean(packaged), observedAt: new Date().toISOString() };
}
async function emit(loaded: Loaded, step: string) {
  await loaded.input.onProgress?.({ step, status: 'completed', timestamp: new Date().toISOString(), details: { finalization: observation(loaded) } });
}
async function cleanOwnTemps(loaded: Loaded) {
  for (const file of [loaded.stateFile, loaded.resultFile, loaded.archiveFile, path.join(loaded.jobDir, 'checksums-sha256.txt')]) {
    const basename = path.basename(file), parent = path.dirname(file), names = await readdir(parent).catch(error => { if (missing(error)) return []; throw error; });
    for (const name of names) if (name.startsWith(basename + '.') && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name.slice(basename.length + 1))) {
      const temporary = path.join(parent, name); await regular(temporary); await unlink(temporary);
    }
  }
}
async function result(loaded: Loaded): Promise<CompletionPipelineResult> {
  const raw = await bytes(loaded.resultFile, limits.resultBytes), expected = loaded.state.generation!.result;
  if (raw.byteLength !== expected.bytes || digest(raw) !== expected.sha256) throw new Error('Completion result changed before return');
  const value = json(raw) as Result;
  if (!value || Object.keys(value).some(key => !['qualityBefore', 'qualityAfter', 'validationAfter', 'reviewedSuggestions'].includes(key))
    || !value.qualityBefore || !value.qualityAfter || !value.validationAfter || !Array.isArray(value.reviewedSuggestions)) throw new Error('Invalid retained completion result');
  return { ...value, packagePath: loaded.input.packagePath };
}
export async function inspectPipelineFinalization(input: Input, options: { verifyWorkingFiles: boolean }) { return observation(await load(input, options.verifyWorkingFiles)); }
/** Returns only the fixed, verified private initial archive. The API keeps its job lock through delivery. */
export async function verifiedInitialArchive(input: Input, expectedSha256: string, options: { verifyWorkingFiles: boolean }) {
  const loaded = await load(input, options.verifyWorkingFiles);
  if (!hash(expectedSha256) || expectedSha256 !== loaded.state.package?.archive.sha256) throw new Error('Initial archive pin differs from retained receipt');
  return { path: loaded.archiveFile, ...loaded.state.package.archive };
}
/** Internal facade driver. generate performs the actual report and seven-writer computation under the same owner. */
export async function runPipelineFinalization(input: Input, generate: () => Promise<Result>): Promise<CompletionPipelineResult> {
  await input.onCheckpoint?.(); let loaded = await load(input, true); await cleanOwnTemps(loaded);
  if (!loaded.state.generation) {
    await mkdir(loaded.root).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }); await directory(loaded.root);
    if (!loaded.hasState) await writeJson(loaded.stateFile, loaded.state, limits.journalBytes);
    const generated = await generate();
    await safeJsonWrite(path.join(input.provenanceDir, 'execution-context.json'), input.executionContext);
    await input.onCheckpoint?.();
    const completion = await inspectCompletionSteps(input, { verifyWorkingFiles: true });
    if (!completion.complete || !completion.headSha256) throw new Error('Complete handoffs required for generation commit');
    const writers = input.writerProtocol ? await inspectWriterCheckpoints(input, { verifyWorkingFiles: true }) : undefined;
    if (writers && (!writers.complete || !writers.headSha256)) throw new Error('Complete writer receipts required for generation commit');
    if (writers) await safeJsonWrite(path.join(input.provenanceDir, 'writer-checkpoints.json'), writers);
    await writeJson(loaded.resultFile, generated, limits.resultBytes);
    const body: GenerationBody = { bindingSha256: loaded.bindingSha256, completionHeadSha256: completion.headSha256,
      ...(writers ? { writerHeadSha256: writers.headSha256! } : {}),
      inventory: await scan(loaded.jobDir, input.onCheckpoint), result: await proof(loaded.resultFile, limits.resultBytes), producer: producer(input), committedAt: new Date().toISOString() };
    loaded.state.generation = { ...body, sha256: digest(JSON.stringify(body)) };
    await writeJson(loaded.stateFile, loaded.state, limits.journalBytes); await emit(loaded, 'finalization-generation-commit');
  } else await emit(loaded, 'finalization-generation-reuse');
  if (loaded.state.package) { await emit(loaded, 'finalization-package-reuse'); return result(loaded); }
  await input.onCheckpoint?.();
  loaded = await load({ ...input, finalizationAnchor: observation(loaded) }, true);
  if (loaded.state.package) { await emit(loaded, 'finalization-package-reuse'); return result(loaded); }
  await input.onProgress?.({ step: 'packaging', status: 'started', timestamp: new Date().toISOString() });
  const checksumsFile = path.join(loaded.jobDir, 'checksums-sha256.txt');
  await writeChecksums(checksumsFile, loaded.state.generation!.inventory);
  await zipDirectory(loaded.jobDir, input.packagePath);
  // ZIP closure precedes the stop boundary: preserve/commit its exact bytes before reporting completion.
  const archive = await proof(input.packagePath, limits.fileBytes);
  if (!same(await scan(loaded.jobDir), loaded.state.generation!.inventory)) throw new Error('Generated files changed during archive creation');
  await preserveArchive(input.packagePath, loaded.archiveFile, archive);
  const body: PackageBody = { generationSha256: loaded.state.generation!.sha256, archive, checksums: await proof(checksumsFile, limits.journalBytes), producer: producer(input), committedAt: new Date().toISOString() };
  loaded.state.package = { ...body, sha256: digest(JSON.stringify(body)) };
  await writeJson(loaded.stateFile, loaded.state, limits.journalBytes); await emit(loaded, 'finalization-package-commit');
  await input.onProgress?.({ step: 'packaging', status: 'completed', timestamp: new Date().toISOString() });
  return result(loaded);
}
