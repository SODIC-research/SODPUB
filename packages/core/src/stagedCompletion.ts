import {evidenceProfileBinding} from './evidenceProfile.js';
import { lstat, mkdir, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { writeAtomicJson } from './atomicJson.js';
import { inspectPreparationSteps } from './stagedPreparation.js';
import { PREPARATION_PROTOCOL } from './preparationProtocol.js';
import { COMPLETION_PROTOCOL, COMPLETION_STEPS, COMPLETION_OUTPUTS, COMPLETION_LIMITS as limits, type CompletionStep, type CompletionObservation } from './completionProtocol.js';
import { runImprovementTask, runMetadataTask, runProvenanceTask, runReportTask } from './pipeline/completion.js';
import { checkpointDigest as digest, checkpointMissing as missing, checkpointDirectory as directory, checkpointRegular as regular, readCheckpointBytes as bytes } from './pipeline/checkpointFiles.js';
import type { CompletionPipelineInput, PipelineExecutionContext } from './pipeline.js';
import type { RunLogEntry } from './types.js';

export type StagedCompletionInput = CompletionPipelineInput & { executionContext: PipelineExecutionContext };
type Improvement = Awaited<ReturnType<typeof runImprovementTask>>;
type Metadata = Awaited<ReturnType<typeof runMetadataTask>>;
type Provenance = Awaited<ReturnType<typeof runProvenanceTask>>;
type TaskValue = Improvement | Metadata | Provenance;
type Proof = { name: string; bytes: number; sha256: string };
type ReceiptBody = { step: CompletionStep; bindingSha256: string; parentSha256: string | null; snapshot: { bytes: number; sha256: string }; outputs: Proof[];
  events: RunLogEntry[]; completedAt: string; producer: { coordinator: 'local' | 'zeebe'; attempt: number | null; intentEpoch: string | null } };
type Receipt = ReceiptBody & { sha256: string };
type Journal = { schemaVersion: typeof COMPLETION_PROTOCOL; bindingSha256: string; completed: Receipt[] };
type Snapshot = { schemaVersion: 'sodpub-completion-value-1'; bindingSha256: string; step: CompletionStep; result: TaskValue; artifacts: Array<Proof & { base64: string }> };
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const activities = {
  improve: [['human-review', 'completed'], ['csv-improvement', 'started'], ['csv-improvement', 'completed']],
  metadata: [['shacl-validation', 'started'], ['shacl-validation', 'completed'], ['metadata-generation', 'started'], ['metadata-generation', 'completed']],
  provenance: [['provenance-generation', 'started'], ['provenance-generation', 'completed']]
} as const;
const decode = (value: Buffer) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(value));
const snapshotFile = (root: string, step: CompletionStep) => path.join(root, `${step}.json`);
async function insideFile(root: string, relative: string) {
  // Paths come only from the fixed source-owned vocabulary, never the journal.
  const parts = relative.split('/'); let parent = root;
  for (const part of parts.slice(0, -1)) { parent = path.join(parent, part); await directory(parent); }
  return path.join(parent, parts.at(-1)!);
}
async function write(file: string, value: unknown, maximum: number = limits.valueBytes) {
  if (Buffer.byteLength(JSON.stringify(value, null, 2)) > maximum) throw new Error('Completion checkpoint exceeds byte limit');
  const present = await lstat(file).catch(error => { if (missing(error)) return null; throw error; });
  if (present && (!present.isFile() || present.isSymbolicLink())) throw new Error('Unsafe completion checkpoint destination');
  await writeAtomicJson(file, value);
}

async function load(input: StagedCompletionInput, verifyWorkingFiles: boolean) {
  const context = input.executionContext;
  if (!context || context.operation !== 'complete' || context.jobId !== input.jobId || !hash(context.implementation) || !hash(context.sourceSha256)
    || !hash(context.submissionSha256) || !['local', 'zeebe'].includes(context.coordinator) || input.preparationProtocol !== PREPARATION_PROTOCOL
    || input.completionProtocol !== COMPLETION_PROTOCOL || !Array.isArray(input.decisions)) throw new Error('Exact managed completion context and sealed decisions required');
  const jobDir = await directory(input.jobDir);
  for (const [configured, expected] of [[input.provenanceDir, 'provenance'], [input.metadataDir, 'metadata'], [input.validationDir, 'validation'], [input.reportDir, 'report']]) {
    if (await directory(configured) !== path.join(jobDir, expected)) throw new Error('Completion output directory differs from job layout');
  }
  if (path.resolve(input.originalCsvPath) !== path.join(path.resolve(input.jobDir), 'original', 'dataset.csv')
    || path.resolve(input.improvedCsvPath) !== path.join(path.resolve(input.jobDir), 'improved', 'dataset_improved.csv')) throw new Error('Completion CSV paths differ from job layout');
  await directory(path.join(jobDir, 'original')); await directory(path.join(jobDir, 'improved'));
  const preparation = await inspectPreparationSteps({ ...input, executionContext: { ...context, operation: 'prepare' } });
  if (!preparation.complete || !preparation.headSha256) throw new Error('A complete sealed preparation is required');
  const bindingSha256 = digest(JSON.stringify([COMPLETION_PROTOCOL, input.jobId, context.sourceSha256, context.implementation, context.coordinator,
    preparation.bindingSha256, preparation.headSha256, context.submissionSha256, digest(JSON.stringify(input.decisions)), input.reviewMode ?? null,
    input.delimiter ?? null, input.title, input.description,...evidenceProfileBinding(input.evidenceProfile)]));
  const root = path.join(jobDir, 'provenance', 'completion-stages'), stateFile = path.join(root, 'state.json');
  const exists = await lstat(root).then(() => true).catch(error => { if (missing(error)) return false; throw error; });
  if (exists) await directory(root);
  let hasState = false, state: Journal = { schemaVersion: COMPLETION_PROTOCOL, bindingSha256, completed: [] };
  if (exists) {
    try { state = decode(await bytes(stateFile, limits.journalBytes)); hasState = true; }
    catch (error) {
      if (!missing(error)) throw error;
      if ((await readdir(root)).some(name => !/^state\.json\.[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name))) throw new Error('Completion journal missing beside sealed outputs; adoption is refused');
    }
  }
  if (!state || Object.keys(state).some(key => !['schemaVersion', 'bindingSha256', 'completed'].includes(key)) || state.schemaVersion !== COMPLETION_PROTOCOL
    || state.bindingSha256 !== bindingSha256 || !Array.isArray(state.completed) || state.completed.length > COMPLETION_STEPS.length) throw new Error('Completion checkpoint binding changed or is damaged');
  const anchor = input.completionAnchor;
  if (anchor && (anchor.bindingSha256 !== bindingSha256 || state.completed.length < anchor.completedSteps.length
    || anchor.completedSteps.some((step, index) => step !== COMPLETION_STEPS[index])
    || anchor.completedSteps.length > 0 && state.completed[anchor.completedSteps.length - 1]?.sha256 !== anchor.headSha256)) throw new Error('Completion prefix differs from the retained execution anchor');
  const values: Partial<Record<CompletionStep, TaskValue>> = {};
  let parentSha256: string | null = null; const originalEvents: RunLogEntry[] = [];
  for (const [index, receipt] of state.completed.entries()) {
    const { sha256, ...body } = receipt;
    if (receipt.step !== COMPLETION_STEPS[index] || receipt.bindingSha256 !== bindingSha256 || receipt.parentSha256 !== parentSha256 || !hash(sha256)
      || digest(JSON.stringify(body)) !== sha256 || !time(receipt.completedAt) || !receipt.snapshot || !hash(receipt.snapshot.sha256)
      || !Number.isSafeInteger(receipt.snapshot.bytes) || receipt.snapshot.bytes < 0 || receipt.snapshot.bytes > limits.valueBytes
      || !Array.isArray(receipt.outputs) || JSON.stringify(receipt.outputs.map(item => item.name)) !== JSON.stringify(COMPLETION_OUTPUTS[receipt.step])
      || !Array.isArray(receipt.events) || receipt.events.length !== activities[receipt.step].length
      || receipt.events.some((entry, at) => !entry || entry.step !== activities[receipt.step][at][0] || entry.status !== activities[receipt.step][at][1] || !time(entry.timestamp))
      || !receipt.producer || receipt.producer.coordinator !== context.coordinator
      || !(receipt.producer.attempt === null || Number.isSafeInteger(receipt.producer.attempt) && receipt.producer.attempt >= 0)
      || !(receipt.producer.intentEpoch === null || hash(receipt.producer.intentEpoch))) throw new Error('Invalid sealed completion receipt');
    const raw = await bytes(snapshotFile(root, receipt.step), limits.valueBytes);
    if (raw.byteLength !== receipt.snapshot.bytes || digest(raw) !== receipt.snapshot.sha256) throw new Error('Sealed completion snapshot changed');
    const value = decode(raw) as Snapshot;
    originalEvents.push(...receipt.events);
    if (!value || Object.keys(value).some(key => !['schemaVersion', 'bindingSha256', 'step', 'result', 'artifacts'].includes(key))
      || value.schemaVersion !== 'sodpub-completion-value-1' || value.bindingSha256 !== bindingSha256 || value.step !== receipt.step
      || !value.result || typeof value.result !== 'object' || 'input' in value.result || JSON.stringify(value.result.runLog) !== JSON.stringify(originalEvents)
      || !Array.isArray(value.artifacts) || value.artifacts.length !== receipt.outputs.length) throw new Error('Invalid completion snapshot');
    for (const [at, expected] of receipt.outputs.entries()) {
      const artifact = value.artifacts[at];
      if (!hash(expected.sha256) || !Number.isSafeInteger(expected.bytes) || expected.bytes < 0 || expected.bytes > limits.valueBytes
        || !artifact || artifact.name !== expected.name || artifact.sha256 !== expected.sha256 || artifact.bytes !== expected.bytes || typeof artifact.base64 !== 'string') throw new Error('Invalid completion artifact proof');
      const retained = Buffer.from(artifact.base64, 'base64');
      if (retained.byteLength !== expected.bytes || retained.toString('base64') !== artifact.base64 || digest(retained) !== expected.sha256) throw new Error('Sealed completion artifact changed');
      if (verifyWorkingFiles) {
        const working = await bytes(await insideFile(jobDir, COMPLETION_OUTPUTS[receipt.step][at]), limits.valueBytes);
        if (working.byteLength !== expected.bytes || digest(working) !== expected.sha256) throw new Error('Committed completion output changed; exact restoration or a new job is required');
      }
    }
    values[receipt.step] = value.result; parentSha256 = sha256;
  }
  return { input, jobDir, root, stateFile, state, hasState, values, bindingSha256, preparationHeadSha256: preparation.headSha256, verifyWorkingFiles };
}
type Loaded = Awaited<ReturnType<typeof load>>;
function observation(loaded: Loaded): CompletionObservation {
  const { input, state } = loaded;
  return { schemaVersion: 'sodpub-completion-observation-1', methodVersion: COMPLETION_PROTOCOL, jobId: input.jobId,
    sourceSha256: input.executionContext.sourceSha256, implementation: input.executionContext.implementation, submissionSha256: input.executionContext.submissionSha256!,
    preparationHeadSha256: loaded.preparationHeadSha256, bindingSha256: loaded.bindingSha256, completedSteps: state.completed.map(item => item.step),
    receiptSha256s: state.completed.map(item => item.sha256), headSha256: state.completed.at(-1)?.sha256 ?? null, complete: state.completed.length === COMPLETION_STEPS.length,
    outputFilesVerified: state.completed.reduce((sum, item) => sum + item.outputs.length, 0), workingFilesVerified: loaded.verifyWorkingFiles, observedAt: new Date().toISOString() };
}
async function cleanOwnTemps(loaded: Loaded) {
  for (const file of [loaded.stateFile, ...COMPLETION_STEPS.map(step => snapshotFile(loaded.root, step))]) {
    const basename = path.basename(file), names = await readdir(path.dirname(file)).catch(error => { if (missing(error)) return []; throw error; });
    for (const name of names) if (name.startsWith(basename + '.') && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name.slice(basename.length + 1))) {
      const temporary = path.join(path.dirname(file), name); await regular(temporary); await unlink(temporary);
    }
  }
}
async function executeStep(loaded: Loaded, step: CompletionStep) {
  const { input } = loaded, index = COMPLETION_STEPS.indexOf(step);
  if (index < 0 || index > loaded.state.completed.length) throw new Error('Completion steps must execute in declared order');
  await input.onCheckpoint?.(); await cleanOwnTemps(loaded);
  if (index < loaded.state.completed.length) {
    const current = observation(loaded);
    await input.onProgress?.({ step: 'completion-reuse', status: 'completed', timestamp: new Date().toISOString(), details: { completion: current, reusedStep: step } });
    return { observation: current, reused: true, result: loaded.values[step]! };
  }
  await mkdir(loaded.root).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }); await directory(loaded.root);
  if (!loaded.hasState) { await write(loaded.stateFile, loaded.state, limits.journalBytes); loaded.hasState = true; }
  const previous = index ? loaded.values[COMPLETION_STEPS[index - 1]]! : null;
  const eventCount = previous?.runLog.length ?? 0;
  // The saved earlier task keeps its original event array when a later task appends observations.
  const prior = previous ? { ...previous, runLog: [...previous.runLog] } : null;
  const result: TaskValue = step === 'improve' ? await runImprovementTask(input) : step === 'metadata'
    ? await runMetadataTask(input, prior as Improvement) : await runProvenanceTask(input, prior as Metadata);
  await input.onCheckpoint?.();
  const artifacts: Snapshot['artifacts'] = [];
  for (const name of COMPLETION_OUTPUTS[step]) {
    const raw = await bytes(await insideFile(loaded.jobDir, name), limits.valueBytes);
    artifacts.push({ name, bytes: raw.byteLength, sha256: digest(raw), base64: raw.toString('base64') });
  }
  await write(snapshotFile(loaded.root, step), { schemaVersion: 'sodpub-completion-value-1', bindingSha256: loaded.bindingSha256, step, result, artifacts } satisfies Snapshot);
  const raw = await bytes(snapshotFile(loaded.root, step), limits.valueBytes);
  const body: ReceiptBody = { step, bindingSha256: loaded.bindingSha256, parentSha256: loaded.state.completed.at(-1)?.sha256 ?? null,
    snapshot: { bytes: raw.byteLength, sha256: digest(raw) }, outputs: artifacts.map(({ base64: _raw, ...item }) => item), events: result.runLog.slice(eventCount),
    completedAt: new Date().toISOString(), producer: { coordinator: input.executionContext.coordinator, attempt: input.executionContext.attempt ?? null, intentEpoch: input.executionContext.intentEpoch ?? null } };
  loaded.state.completed.push({ ...body, sha256: digest(JSON.stringify(body)) });
  await write(loaded.stateFile, loaded.state, limits.journalBytes); loaded.values[step] = result;
  const current = observation(loaded);
  await input.onProgress?.({ step: 'completion-commit', status: 'completed', timestamp: new Date().toISOString(), details: { completion: current } });
  await input.onCheckpoint?.();
  return { observation: current, reused: false, result };
}

/** Read-only original snapshot verification; working files are checked only before initial completion is accepted. */
export async function inspectCompletionSteps(input: StagedCompletionInput, options: { verifyWorkingFiles: boolean }) {
  return observation(await load(input, options.verifyWorkingFiles));
}
/** One actual task, under the caller's exclusive job/data ownership. Out-of-order adoption is refused. */
export async function runCompletionStep(input: StagedCompletionInput, step: CompletionStep) { return executeStep(await load(input, true), step); }

/** Finish/reuse all three handoffs and return original provenance context without rerunning reports. */
export async function prepareStagedCompletionReport(input: StagedCompletionInput) {
  const loaded = await load(input, true);
  for (const step of COMPLETION_STEPS) await executeStep(loaded, step);
  const checked = await load({ ...input, completionAnchor: observation(loaded) }, true);
  if (checked.state.completed.length !== COMPLETION_STEPS.length) throw new Error('Complete handoffs required before report generation');
  return checked.values.provenance as Provenance;
}
export async function runStagedCompletionArtifacts(input: StagedCompletionInput) {
  return runReportTask(input, await prepareStagedCompletionReport(input));
}
