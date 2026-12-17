import {evidenceProfileBinding} from './evidenceProfile.js';
import { createHash } from 'node:crypto';
import { lstat, mkdir, open, realpath, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { withJsonFileAccess, writeAtomicJson } from './atomicJson.js';
import { parseCsvBuffer } from './csv.js';
import { preCheckCsv } from './precheck.js';
import { profileCsv } from './profiling.js';
import { validateDataset } from './validation.js';
import { computeQuality, createQualityMethodology } from './quality.js';
import { generateSuggestions } from './suggestions.js';
import { createRunLog } from './provenance.js';
import { PREPARATION_PROTOCOL, PREPARATION_STEPS, PREPARATION_LIMITS as limits, type PreparationStep, type PreparationObservation } from './preparationProtocol.js';
import type { InitialPipelineInput, PipelineExecutionContext, runInitialPipeline } from './pipeline.js';
import type { RunLogEntry } from './types.js';

type Input = InitialPipelineInput & { executionContext: PipelineExecutionContext };
type InitialResult = Awaited<ReturnType<typeof runInitialPipeline>>;
type FileProof = { name: string; bytes: number; sha256: string };
type ReceiptBody = { step: PreparationStep; bindingSha256: string; parentSha256: string | null; files: FileProof[]; events: RunLogEntry[]; completedAt: string;
  producer: { coordinator: 'local' | 'zeebe'; attempt: number | null; intentEpoch: string | null } };
type Receipt = ReceiptBody & { sha256: string };
type Journal = { schemaVersion: typeof PREPARATION_PROTOCOL; bindingSha256: string; completed: Receipt[] };
const digest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const steps = {
  precheck: { activity: 'pre-check', files: ['precheck', 'dialect'] },
  profile: { activity: 'profiling', files: ['profile'] },
  validate: { activity: 'validation', files: ['validation'] },
  suggest: { activity: 'best-practice-suggestions', files: ['suggestions', 'runLog', 'context'] }
} as const;

async function directory(value: string) {
  const stat = await lstat(value), actual = await realpath(value);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Unsafe preparation directory');
  return actual;
}
async function regular(file: string) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Unsafe preparation file');
  return stat;
}
async function bytes(file: string, maximum: number) {
  return withJsonFileAccess(file, async () => {
    const before = await regular(file);
    if (before.size > maximum) throw new Error('Preparation value exceeds byte limit');
    const handle = await open(file, 'r');
    try {
      const raw = Buffer.alloc(before.size + 1); let count = 0;
      while (count < raw.byteLength) {
        const next = await handle.read(raw, count, Math.min(65536, raw.byteLength - count), count); if (!next.bytesRead) break; count += next.bytesRead;
      }
      const value = raw.subarray(0, count), after = await regular(file), held = await handle.stat();
      if (value.byteLength > maximum || before.size !== value.byteLength || before.ino !== after.ino || before.dev !== after.dev
        || before.mtimeMs !== after.mtimeMs || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size) throw new Error('Preparation input changed while reading');
      return value;
    } finally { await handle.close(); }
  });
}
async function proof(file: string, name: string): Promise<FileProof> {
  return withJsonFileAccess(file, async () => {
    const before = await regular(file);
    if (before.size > limits.valueBytes) throw new Error('Preparation value exceeds byte limit');
    const handle = await open(file, 'r'), checksum = createHash('sha256'), chunk = Buffer.alloc(65536); let count = 0;
    try {
      while (true) {
        const next = await handle.read(chunk, 0, chunk.byteLength, count); if (!next.bytesRead) break;
        checksum.update(chunk.subarray(0, next.bytesRead)); count += next.bytesRead;
        if (count > limits.valueBytes || count > before.size) throw new Error('Preparation output grew while hashing');
      }
      const after = await regular(file), held = await handle.stat();
      if (before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs || count !== before.size || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size) throw new Error('Preparation output changed while hashing');
      return { name, bytes: count, sha256: checksum.digest('hex') };
    } finally { await handle.close(); }
  });
}
async function load(input: Input, retainedParsed?: ReturnType<typeof parseCsvBuffer>) {
  const context = input.executionContext;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.jobId)
    || !context || context.jobId !== input.jobId || context.operation !== 'prepare' || !hash(context.sourceSha256) || !hash(context.implementation)
    || !['local', 'zeebe'].includes(context.coordinator)) throw new Error('Exact preparation execution context required');
  const provenance = await directory(input.provenanceDir), validation = await directory(input.validationDir);
  const root = path.join(provenance, 'preparation-stages');
  const exists = await lstat(root).then(() => true).catch(error => { if (missing(error)) return false; throw error; });
  if (exists) await directory(root);
  const source = await bytes(input.originalCsvPath, limits.valueBytes);
  if (digest(source) !== context.sourceSha256) throw new Error('Preparation source differs from execution intent');
  if (retainedParsed && input.delimiter !== undefined && input.delimiter !== retainedParsed.delimiter) throw new Error('Preparation delimiter changed');
  const parsed = retainedParsed ?? parseCsvBuffer(source, { delimiter: input.delimiter });
  const bindingSha256 = digest(JSON.stringify([PREPARATION_PROTOCOL, input.jobId, context.sourceSha256, context.implementation,
    context.coordinator, parsed.delimiter, input.title, input.description,...evidenceProfileBinding(input.evidenceProfile)]));
  const files: Record<string, string> = {
    precheck: path.join(root, 'precheck.json'), profile: path.join(root, 'profile.json'), validation: path.join(root, 'validation.json'),
    dialect: path.join(provenance, 'csv-dialect.json'), suggestions: path.join(provenance, 'suggestions.json'),
    runLog: path.join(provenance, 'bpmn-run-log-initial.json'), context: path.join(provenance, 'execution-context-initial.json')
  };
  const stateFile = path.join(root, 'state.json');
  let hasState = false;
  let state: Journal = { schemaVersion: PREPARATION_PROTOCOL, bindingSha256, completed: [] };
  if (exists) {
    try { state = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await bytes(stateFile, limits.journalBytes))); hasState = true; }
    catch (error) {
      if (!missing(error)) throw error;
      if ((await readdir(root)).some(name => !/^state\.json\.[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name))) throw new Error('Preparation journal is missing beside existing outputs; do not adopt or overwrite them');
    }
  }
  if (Object.keys(state).some(key => !['schemaVersion', 'bindingSha256', 'completed'].includes(key)) || state.schemaVersion !== PREPARATION_PROTOCOL || state.bindingSha256 !== bindingSha256 || !Array.isArray(state.completed) || state.completed.length > PREPARATION_STEPS.length) throw new Error('Preparation checkpoint binding changed or is damaged');
  const anchor = input.preparationAnchor;
  if (anchor && (anchor.bindingSha256 !== bindingSha256 || state.completed.length < anchor.completedSteps.length
    || anchor.completedSteps.some((step, index) => step !== PREPARATION_STEPS[index])
    || anchor.completedSteps.length > 0 && state.completed[anchor.completedSteps.length - 1]?.sha256 !== anchor.headSha256)) throw new Error('Preparation prefix differs from the independently retained execution anchor');
  let parentSha256: string | null = null;
  for (const [index, receipt] of state.completed.entries()) {
    const { sha256, ...body } = receipt;
    if (receipt.step !== PREPARATION_STEPS[index] || receipt.bindingSha256 !== bindingSha256 || receipt.parentSha256 !== parentSha256 || !hash(sha256) || digest(JSON.stringify(body)) !== sha256
      || !time(receipt.completedAt) || !Array.isArray(receipt.events) || receipt.events.length !== 2
      || receipt.events.some((entry, at) => entry.step !== steps[receipt.step].activity || entry.status !== (at ? 'completed' : 'started') || !time(entry.timestamp))
      || !receipt.producer || receipt.producer.coordinator !== context.coordinator
      || !(receipt.producer.attempt === null || Number.isSafeInteger(receipt.producer.attempt) && receipt.producer.attempt >= 0)
      || !(receipt.producer.intentEpoch === null || hash(receipt.producer.intentEpoch))
      || !Array.isArray(receipt.files) || JSON.stringify(receipt.files.map(entry => entry.name)) !== JSON.stringify(steps[receipt.step].files)) throw new Error('Invalid sealed preparation receipt');
    for (const item of receipt.files) {
      if (!hash(item.sha256) || !Number.isSafeInteger(item.bytes) || item.bytes < 0 || item.bytes > limits.valueBytes) throw new Error('Invalid preparation file proof');
      const actual = await proof(files[item.name], item.name);
      if (actual.sha256 !== item.sha256 || actual.bytes !== item.bytes) throw new Error('Sealed preparation output changed; exact restoration or a new job is required');
    }
    parentSha256 = sha256;
  }
  return { input, root, validation, stateFile, hasState, files, state, bindingSha256, parsed };
}
type Loaded = Awaited<ReturnType<typeof load>>;
function observation(value: Loaded): PreparationObservation {
  return { schemaVersion: 'sodpub-preparation-observation-1', methodVersion: PREPARATION_PROTOCOL, jobId: value.input.jobId,
    sourceSha256: value.input.executionContext.sourceSha256, implementation: value.input.executionContext.implementation,
    bindingSha256: value.bindingSha256, completedSteps: value.state.completed.map(entry => entry.step), receiptSha256s: value.state.completed.map(entry => entry.sha256), headSha256: value.state.completed.at(-1)?.sha256 ?? null,
    complete: value.state.completed.length === PREPARATION_STEPS.length, outputFilesVerified: value.state.completed.reduce((count, entry) => count + entry.files.length, 0), observedAt: new Date().toISOString() };
}
async function write(file: string, value: unknown) {
  if (Buffer.byteLength(JSON.stringify(value, null, 2)) > limits.valueBytes) throw new Error('Preparation value exceeds byte limit');
  const present = await lstat(file).catch(error => { if (missing(error)) return null; throw error; });
  if (present && (!present.isFile() || present.isSymbolicLink())) throw new Error('Unsafe preparation destination');
  await writeAtomicJson(file, value);
}
async function value<T>(loaded: Loaded, step: PreparationStep): Promise<T> {
  const name = step === 'validate' ? 'validation' : step, raw = await bytes(loaded.files[name], limits.valueBytes);
  const expected = loaded.state.completed.find(entry => entry.step === step)?.files.find(entry => entry.name === name);
  if (!expected || digest(raw) !== expected.sha256 || raw.byteLength !== expected.bytes) throw new Error('Preparation value changed before use');
  const snapshot = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  if (snapshot.schemaVersion !== 'sodpub-preparation-value-1' || snapshot.bindingSha256 !== loaded.bindingSha256 || snapshot.step !== step || !snapshot.result || typeof snapshot.result !== 'object') throw new Error('Invalid preparation value');
  return snapshot.result as T;
}
async function snapshot(loaded: Loaded, step: PreparationStep, result: unknown) {
  await write(loaded.files[step === 'validate' ? 'validation' : step], { schemaVersion: 'sodpub-preparation-value-1', bindingSha256: loaded.bindingSha256, step, result });
}

async function cleanOwnTemporaryFiles(loaded: Loaded) {
  const destinations = [loaded.stateFile, ...Object.values(loaded.files), ...['quality-before.json', 'quality-methodology.json', 'validation-result.json'].map(name => path.join(loaded.validation, name))];
  for (const file of destinations) {
    const parent = path.dirname(file), basename = path.basename(file), entries = await readdir(parent).catch(error => { if (missing(error)) return []; throw error; });
    for (const name of entries) if (name.startsWith(basename + '.') && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/.test(name.slice(basename.length + 1))) {
      const temporary = path.join(parent, name); await regular(temporary); await unlink(temporary);
    }
  }
}

/** Read-only complete prefix verification. Caller supplies exclusive job ownership/locking. */
export async function inspectPreparationSteps(input: Input) { return observation(await load(input)); }

/** Execute one actual preparation task, or verify/reuse its exact committed result. No out-of-order adoption. */
export async function runPreparationStep(input: Input, step: PreparationStep) {
  return executeStep(await load(input), step);
}
async function executeStep(loaded: Loaded, step: PreparationStep) {
  const input = loaded.input, index = PREPARATION_STEPS.indexOf(step);
  if (index < 0 || index > loaded.state.completed.length) throw new Error('Preparation steps must execute in declared order');
  await input.onCheckpoint?.();
  await cleanOwnTemporaryFiles(loaded);
  if (index < loaded.state.completed.length) {
    const current = observation(loaded);
    await input.onProgress?.({ step: 'preparation-reuse', status: 'completed', timestamp: new Date().toISOString(), details: { preparation: current, reusedStep: step } });
    return { observation: current, reused: true };
  }
  await mkdir(loaded.root).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; });
  await directory(loaded.root);
  if (!loaded.hasState) { await write(loaded.stateFile, loaded.state); loaded.hasState = true; }
  const events: RunLogEntry[] = [];
  const emit = async (status: 'started' | 'completed', details?: Record<string, unknown>) => {
    const entry: RunLogEntry = { step: steps[step].activity, status, timestamp: new Date().toISOString(), ...(details ? { details } : {}) };
    events.push(entry); await input.onProgress?.(entry);
  };
  await emit('started');
  if (step === 'precheck') {
    const result = preCheckCsv(loaded.parsed);
    await write(loaded.files.dialect, { schemaVersion: 'sodpub-csv-dialect-1', delimiter: loaded.parsed.delimiter, selection: input.delimiter === undefined ? 'automatic' : 'explicit', encoding: 'UTF-8' });
    await snapshot(loaded, step, result); await emit('completed', { rowCount: result.rowCount, columnCount: result.columnCount });
  } else if (step === 'profile') {
    const result = profileCsv(loaded.parsed); await snapshot(loaded, step, result); await emit('completed', { duplicateRowCount: result.duplicateRowCount });
  } else if (step === 'validate') {
    const preCheck = await value<InitialResult['preCheck']>(loaded, 'precheck'), profile = await value<InitialResult['profile']>(loaded, 'profile');
    const validation = validateDataset(preCheck, profile), qualityBefore = computeQuality(preCheck, profile, { title: input.title, description: input.description });
    await snapshot(loaded, step, { validation, qualityBefore }); await emit('completed', { issueCount: validation.issues.length });
  } else {
    const profile = await value<InitialResult['profile']>(loaded, 'profile'), suggestions = generateSuggestions(loaded.parsed, profile);
    await write(loaded.files.suggestions, suggestions); await emit('completed', { suggestionCount: suggestions.length });
    await write(loaded.files.runLog, createRunLog([...loaded.state.completed.flatMap(entry => entry.events), ...events]));
    await write(loaded.files.context, input.executionContext);
  }
  await input.onCheckpoint?.();
  const files = await Promise.all(steps[step].files.map(name => proof(loaded.files[name], name)));
  const body: ReceiptBody = { step, bindingSha256: loaded.bindingSha256, parentSha256: loaded.state.completed.at(-1)?.sha256 ?? null, files, events, completedAt: new Date().toISOString(),
    producer: { coordinator: input.executionContext.coordinator, attempt: input.executionContext.attempt ?? null, intentEpoch: input.executionContext.intentEpoch ?? null } };
  loaded.state.completed.push({ ...body, sha256: digest(JSON.stringify(body)) });
  if (Buffer.byteLength(JSON.stringify(loaded.state, null, 2)) > limits.journalBytes) throw new Error('Preparation journal exceeds byte limit');
  await write(loaded.stateFile, loaded.state);
  const current = observation(loaded);
  await input.onProgress?.({ step: 'preparation-commit', status: 'completed', timestamp: new Date().toISOString(), details: { preparation: current } });
  await input.onCheckpoint?.();
  return { observation: current, reused: false };
}

/** Existing API prepare section implemented through four separately executable, receipt-bound tasks. */
export async function runStagedPreparation(input: Input): Promise<InitialResult & { preparation: PreparationObservation }> {
  const running = await load(input);
  for (const step of PREPARATION_STEPS) await executeStep(running, step);
  return finishStagedPreparation({ ...input, preparationAnchor: observation(running) });
}

/** Publish legacy projections/return values from four complete receipts; never execute an earlier task. */
export async function finishStagedPreparation(input: Input): Promise<InitialResult & { preparation: PreparationObservation }> {
  const loaded = await load(input);
  if (loaded.state.completed.length !== PREPARATION_STEPS.length) throw new Error('Four committed preparation tasks required');
  const preCheck = await value<InitialResult['preCheck']>(loaded, 'precheck'), profile = await value<InitialResult['profile']>(loaded, 'profile');
  const { validation, qualityBefore } = await value<Pick<InitialResult, 'validation' | 'qualityBefore'>>(loaded, 'validate');
  const suggestionBytes = await bytes(loaded.files.suggestions, limits.valueBytes), suggestionProof = loaded.state.completed.at(-1)!.files.find(entry => entry.name === 'suggestions')!;
  if (digest(suggestionBytes) !== suggestionProof.sha256 || suggestionBytes.byteLength !== suggestionProof.bytes) throw new Error('Suggestions changed before preparation return');
  const suggestions = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(suggestionBytes)) as InitialResult['suggestions'];
  // These legacy projections are mutable later; their immutable inputs remain sealed above.
  await write(path.join(loaded.validation, 'quality-before.json'), qualityBefore);
  await write(path.join(loaded.validation, 'quality-methodology.json'), createQualityMethodology());
  await write(path.join(loaded.validation, 'validation-result.json'), validation);
  return { preCheck, profile, validation, qualityBefore, suggestions, runLog: loaded.state.completed.flatMap(entry => entry.events), preparation: observation(loaded) };
}
