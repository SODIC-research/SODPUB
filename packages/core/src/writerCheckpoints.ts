import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, open, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { writeAtomicJson } from './atomicJson.js';
import { inspectCompletionSteps } from './stagedCompletion.js';
import { captureWriterOutputs } from './pipeline/artifactWrites.js';
import { checkpointDigest as digest, checkpointMissing as missing, checkpointDirectory as directory, checkpointRegular as regular, checkpointFileProof as proof, readCheckpointBytes as bytes } from './pipeline/checkpointFiles.js';
import { WRITER_CHECKPOINT_PROTOCOL as protocol, WRITER_CHECKPOINT_STEPS as steps, WRITER_CHECKPOINT_LIMITS as limits, type WriterCheckpointStep, type WriterCheckpointObservation } from './writerCheckpointProtocol.js';
import type { CompletionPipelineInput, PipelineExecutionContext } from './pipeline.js';

type Input = CompletionPipelineInput & { executionContext: PipelineExecutionContext };
type Proof = { bytes: number; sha256: string };
type Output = Proof & { path: string };
type Producer = { coordinator: 'local' | 'zeebe'; attempt: number | null; intentEpoch: string | null };
type ReceiptBody = { step: WriterCheckpointStep; bindingSha256: string; parentSha256: string | null; value: Proof; files: Output[]; directories: string[]; producer: Producer; committedAt: string };
type Receipt = ReceiptBody & { sha256: string };
type Journal = { schemaVersion: typeof protocol; bindingSha256: string; completed: Receipt[] };
type Value = { schemaVersion: 'sodpub-writer-value-1'; bindingSha256: string; step: WriterCheckpointStep; result: Record<string, unknown> };
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const json = (raw: Buffer) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const valueKeys: Record<WriterCheckpointStep, string[]> = {
  reports: ['runLog', 'reviewedSuggestions', 'preCheckAfter', 'profileAfter', 'improvedParsed', 'publicationMetadataDraft', 'profileBefore', 'qualityBefore', 'qualityAfter', 'validationAfter', 'preCheckBefore', 'validationBefore', 'dataDictionaryDraft'],
  core: ['privacyRiskAssessment'], privacyRelease: ['publicationPrivacyGate'], governance: ['researchEvaluationInput'], researchOrchestration: ['sourceFileMetrics'], architecture: ['runtimeEquivalenceInput'], workbenchOperations: [], integrationDistribution: []
};
function validResult(step: WriterCheckpointStep, value: unknown): value is Record<string, unknown> {
  if (!record(value) || Object.keys(value).length !== valueKeys[step].length || !valueKeys[step].every(key => Object.hasOwn(value, key))) return false;
  if (step === 'reports') return Array.isArray(value.runLog) && Array.isArray(value.reviewedSuggestions) && record(value.improvedParsed)
    && Array.isArray(value.improvedParsed.header) && Array.isArray(value.improvedParsed.records) && record(value.qualityBefore) && record(value.qualityAfter) && record(value.validationAfter);
  return step === 'researchOrchestration' ? Array.isArray(value.sourceFileMetrics) : valueKeys[step].every(key => record(value[key]));
}
const validPath = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= limits.pathLength && !/[\x00-\x1f\x7f\\]/.test(value)
  && value.split('/').every(part => Boolean(part) && part !== '.' && part !== '..');
const validProof = (value: Proof, max: number) => value && hash(value.sha256) && Number.isSafeInteger(value.bytes) && value.bytes >= 0 && value.bytes <= max;
async function fileIn(root: string, relative: string) {
  if (!validPath(relative)) throw new Error('Unsupported writer output path');
  let parent = root;
  for (const part of relative.split('/').slice(0, -1)) { parent = path.join(parent, part); await directory(parent); }
  return path.join(parent, relative.split('/').at(-1)!);
}
async function makeDirectory(target: string) {
  await mkdir(target).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }); await directory(target);
}
async function write(file: string, value: unknown, maximum: number) {
  if (Buffer.byteLength(JSON.stringify(value, null, 2)) > maximum) throw new Error('Writer checkpoint JSON exceeds byte limit');
  const exists = await lstat(file).catch(error => { if (missing(error)) return null; throw error; });
  if (exists && (!exists.isFile() || exists.isSymbolicLink())) throw new Error('Unsafe writer checkpoint destination');
  await writeAtomicJson(file, value);
}
const valueFile = (root: string, step: WriterCheckpointStep) => path.join(root, `${step}.json`);
const originalFile = (root: string, step: WriterCheckpointStep, index: number) => path.join(root, `${step}-${String(index).padStart(5, '0')}.bin`);
async function load(input: Input, verifyWorkingFiles: boolean) {
  if (input.writerProtocol !== protocol || !input.finalizationProtocol) throw new Error('Managed writer and finalization protocols required');
  const completion = await inspectCompletionSteps(input, { verifyWorkingFiles });
  if (!completion.complete || !completion.headSha256) throw new Error('Complete sealed computation is required before writer checkpoints');
  const jobDir = await directory(input.jobDir), parent = await directory(path.dirname(jobDir));
  if (path.basename(jobDir) !== 'sodpub-output' || path.basename(parent) !== input.jobId) throw new Error('Writer checkpoint paths differ from job layout');
  const root = path.join(parent, 'writer-stages'), stateFile = path.join(root, 'state.json');
  const bindingSha256 = digest(JSON.stringify([protocol, completion.bindingSha256, completion.headSha256]));
  let state: Journal = { schemaVersion: protocol, bindingSha256, completed: [] }, hasState = false;
  const exists = await lstat(root).then(() => true).catch(error => { if (missing(error)) return false; throw error; });
  if (exists) {
    await directory(root);
    try { state = json(await bytes(stateFile, limits.journalBytes)); hasState = true; }
    catch (error) {
      if (!missing(error)) throw error;
      if ((await readdir(root)).some(name => !/^state\.json\.[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name))) throw new Error('Writer journal missing beside retained files; adoption refused');
    }
  }
  if (!state || Object.keys(state).some(key => !['schemaVersion', 'bindingSha256', 'completed'].includes(key)) || state.schemaVersion !== protocol
    || state.bindingSha256 !== bindingSha256 || !Array.isArray(state.completed) || state.completed.length > steps.length) throw new Error('Damaged writer journal or changed binding');
  const anchor = input.writerAnchor;
  if (anchor && (anchor.bindingSha256 !== bindingSha256 || state.completed.length < anchor.completedSteps.length
    || anchor.completedSteps.some((step, index) => step !== steps[index]) || anchor.completedSteps.length > 0 && state.completed[anchor.completedSteps.length - 1]?.sha256 !== anchor.headSha256)) throw new Error('Writer prefix differs from retained execution anchor');
  const values = new Map<WriterCheckpointStep, Record<string, unknown>>(), owned = new Set<string>(), directories = new Set<string>(); let totalBytes = 0;
  for (const [position, receipt] of state.completed.entries()) {
    if (!receipt || !record(receipt)) throw new Error('Invalid writer receipt');
    const { sha256, ...body } = receipt;
    if (Object.keys(receipt).some(key => !['step', 'bindingSha256', 'parentSha256', 'value', 'files', 'directories', 'producer', 'committedAt', 'sha256'].includes(key))
      || receipt.step !== steps[position] || receipt.bindingSha256 !== bindingSha256 || receipt.parentSha256 !== (state.completed[position - 1]?.sha256 ?? null)
      || !hash(sha256) || digest(JSON.stringify(body)) !== sha256 || !validProof(receipt.value, limits.valueBytes) || !time(receipt.committedAt)
      || !receipt.producer || receipt.producer.coordinator !== input.executionContext.coordinator || !(receipt.producer.attempt === null || Number.isSafeInteger(receipt.producer.attempt) && receipt.producer.attempt >= 0)
      || !(receipt.producer.intentEpoch === null || hash(receipt.producer.intentEpoch)) || !Array.isArray(receipt.files) || !receipt.files.length || receipt.files.length > limits.files
      || !Array.isArray(receipt.directories) || receipt.directories.length > limits.directories) throw new Error('Invalid writer receipt chain');
    const raw = await bytes(valueFile(root, receipt.step), limits.valueBytes);
    if (raw.byteLength !== receipt.value.bytes || digest(raw) !== receipt.value.sha256) throw new Error('Sealed writer context changed');
    const snapshot: Value = json(raw);
    if (!snapshot || Object.keys(snapshot).some(key => !['schemaVersion', 'bindingSha256', 'step', 'result'].includes(key)) || snapshot.schemaVersion !== 'sodpub-writer-value-1'
      || snapshot.bindingSha256 !== bindingSha256 || snapshot.step !== receipt.step || !validResult(receipt.step, snapshot.result)) throw new Error('Unsupported retained writer context');
    values.set(receipt.step, snapshot.result);
    for (const [index, file] of receipt.files.entries()) {
      if (!validPath(file.path) || file.path === 'checksums-sha256.txt' || !validProof(file, limits.fileBytes) || index > 0 && receipt.files[index - 1].path >= file.path || owned.has(file.path)) throw new Error('Invalid or overlapping writer output inventory');
      owned.add(file.path); totalBytes += file.bytes;
      if (owned.size > limits.files || totalBytes > limits.totalBytes) throw new Error('Writer inventory exceeds limits');
      if (!same(await proof(originalFile(root, receipt.step, index), limits.fileBytes), { bytes: file.bytes, sha256: file.sha256 })) throw new Error('Original writer output changed');
      if (verifyWorkingFiles && !same(await proof(await fileIn(jobDir, file.path), limits.fileBytes), { bytes: file.bytes, sha256: file.sha256 })) throw new Error('Committed writer output changed; exact restoration or a new job required');
    }
    for (const [index, name] of receipt.directories.entries()) {
      if (!validPath(name) || index > 0 && receipt.directories[index - 1] >= name) throw new Error('Invalid writer directory inventory');
      directories.add(name); if (directories.size > limits.directories) throw new Error('Writer directory limit exceeded');
      if (verifyWorkingFiles) await directory(await fileIn(jobDir, name));
    }
  }
  return { input, completionHeadSha256: completion.headSha256, root, stateFile, jobDir, bindingSha256, state, hasState, values, owned, directories, totalBytes, verifyWorkingFiles };
}
type Loaded = Awaited<ReturnType<typeof load>>;
function observation(loaded: Loaded): WriterCheckpointObservation {
  const { input, state } = loaded;
  return { schemaVersion: 'sodpub-writer-observation-1', methodVersion: protocol, jobId: input.jobId, sourceSha256: input.executionContext.sourceSha256,
    implementation: input.executionContext.implementation, submissionSha256: input.executionContext.submissionSha256!, completionHeadSha256: loaded.completionHeadSha256,
    bindingSha256: loaded.bindingSha256, completedSteps: state.completed.map(receipt => receipt.step), receiptSha256s: state.completed.map(receipt => receipt.sha256),
    headSha256: state.completed.at(-1)?.sha256 ?? null, complete: state.completed.length === steps.length, outputFilesVerified: loaded.owned.size,
    outputBytes: loaded.totalBytes, workingFilesVerified: loaded.verifyWorkingFiles, observedAt: new Date().toISOString() };
}
async function emit(loaded: Loaded, reused: boolean) {
  await loaded.input.onProgress?.({ step: reused ? 'writer-reuse' : 'writer-commit', status: 'completed', timestamp: new Date().toISOString(), details: { writers: observation(loaded) } });
}
async function preserve(source: string, destination: string, expected: Proof) {
  const previous = await lstat(destination).catch(error => { if (missing(error)) return null; throw error; });
  // Only the uncommitted step's fixed original slot may be replaced by its owner.
  if (previous) { await regular(destination); await unlink(destination); }
  await copyFile(source, destination, constants.COPYFILE_EXCL);
  const handle = await open(destination, 'r+'); try { await handle.sync(); } finally { await handle.close(); }
  if (!same(await proof(destination, limits.fileBytes), expected) || !same(await proof(source, limits.fileBytes), expected)) throw new Error('Writer output changed during preservation');
}
export async function inspectWriterCheckpoints(input: Input, options: { verifyWorkingFiles: boolean }) { return observation(await load(input, options.verifyWorkingFiles)); }
/** Caller holds the job lock; only an exact committed ordered prefix can be skipped. */
export async function createWriterCheckpointSession(input: Input) {
  let loaded = await load(input, true);
  await makeDirectory(loaded.root);
  if (!loaded.hasState) await write(loaded.stateFile, loaded.state, limits.journalBytes);
  return {
    async run<T>(step: WriterCheckpointStep, produce: () => Promise<T>, codec: { encode: (value: T) => Record<string, unknown>; decode: (value: Record<string, unknown>) => T }) {
      await input.onCheckpoint?.();
      if (loaded.values.has(step)) { await emit(loaded, true); await input.onCheckpoint?.(); return { value: codec.decode(loaded.values.get(step)!), reused: true }; }
      if (steps[loaded.state.completed.length] !== step) throw new Error('Writer steps must commit in declared order');
      const captured = await captureWriterOutputs(loaded.jobDir, loaded.owned, produce), encoded = codec.encode(captured.result);
      if (!validResult(step, encoded) || !captured.files.length) throw new Error('Writer did not produce its expected context and files');
      const snapshot: Value = { schemaVersion: 'sodpub-writer-value-1', bindingSha256: loaded.bindingSha256, step, result: encoded };
      await write(valueFile(loaded.root, step), snapshot, limits.valueBytes);
      const files: Output[] = []; let added = 0;
      for (const [index, name] of captured.files.entries()) {
        if (index % 32 === 0) await input.onCheckpoint?.();
        const file = await fileIn(loaded.jobDir, name), expected = await proof(file, limits.fileBytes); added += expected.bytes;
        if (loaded.owned.size + captured.files.length > limits.files || loaded.totalBytes + added > limits.totalBytes) throw new Error('Writer inventory exceeds total limits');
        await preserve(file, originalFile(loaded.root, step, index), expected); files.push({ path: name, ...expected });
      }
      if (new Set([...loaded.directories, ...captured.directories]).size > limits.directories) throw new Error('Writer directory limit exceeded');
      const body: ReceiptBody = { step, bindingSha256: loaded.bindingSha256, parentSha256: loaded.state.completed.at(-1)?.sha256 ?? null,
        value: await proof(valueFile(loaded.root, step), limits.valueBytes), files, directories: captured.directories,
        producer: { coordinator: input.executionContext.coordinator, attempt: input.executionContext.attempt ?? null, intentEpoch: input.executionContext.intentEpoch ?? null }, committedAt: new Date().toISOString() };
      loaded.state.completed.push({ ...body, sha256: digest(JSON.stringify(body)) });
      await write(loaded.stateFile, loaded.state, limits.journalBytes);
      loaded = await load({ ...input, writerAnchor: { bindingSha256: loaded.bindingSha256, completedSteps: loaded.state.completed.map(item => item.step), headSha256: loaded.state.completed.at(-1)!.sha256 } }, true);
      await emit(loaded, false); await input.onCheckpoint?.();
      return { value: codec.decode(loaded.values.get(step)!), reused: false };
    }
  };
}
