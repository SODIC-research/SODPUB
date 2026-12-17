import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { SODPUB_VERSION, IMAGE_IMPORT_LIMITS as limits, isImageImportRequest, isImageImportPlan, isImageImportResult,
  immutableImportedImageMatches, preservationHash, type ImageImportPlan, type ImageImportResult, type ImageImportRow,
  type DeploymentEngine } from '@sodpub/core';
import { streamUntaggedDeploymentImage } from '../../../packages/core/dist/deploymentImageArchives.js';
import { observeDeploymentEngine, probeDeploymentImage } from '../../../packages/core/dist/deploymentDocker.js';
import { verifyInstallationMaterialization } from './installationMaterialization.js';
import { inspectInstallationPreservation } from './installationPreservation.js';
import { InstallationPreservationError, readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';

const json = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const parse = (v: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(v));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function fail(message = 'Image import evidence or target precondition differs'): never { throw new InstallationPreservationError(message); }
const errorKind = (signal: AbortSignal) => signal.aborted ? 'interrupted' as const : 'unavailable' as const;
const stepFile = (directory: string, index: number, kind: 'start' | 'end') => path.join(directory, 'steps', String(index).padStart(2, '0') + '-' + kind + '.json');

/** Own exactly one fixed native Docker CLI; errors never persist daemon output, raw paths or embedded image configuration. */
function loadClient(context: string, signal: AbortSignal) {
  const localAbort = new AbortController(), scope = AbortSignal.any([signal, localAbort.signal, AbortSignal.timeout(limits.commandMs)]);
  scope.throwIfAborted();
  const child = spawn('docker', ['--context', context, 'image', 'load', '--quiet'], { shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  let failed = false, closed = false, stdoutBytes = 0, stderrBytes = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const completion = new Promise<number | null>(resolve => child.once('close', code => { closed = true; resolve(code); }));
  const abort = () => {
    failed = true; if (!closed) child.kill('SIGTERM'); child.stdin.destroy(); child.stdout.destroy(); child.stderr.destroy();
    if (!closed && !timer) { timer = setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, 1000); timer.unref(); }
  };
  const bad = () => { failed = true; localAbort.abort(); };
  child.on('error', bad); child.stdin.on('error', bad); child.stdout.on('error', bad); child.stderr.on('error', bad);
  child.stdout.on('data', (part: Buffer) => { stdoutBytes += part.length; if (stdoutBytes > limits.logBytes) bad(); });
  child.stderr.on('data', (part: Buffer) => { stderrBytes += part.length; if (stderrBytes > limits.logBytes) bad(); });
  scope.addEventListener('abort', abort, { once: true }); if (scope.aborted) abort();
  return {
    async write(part: Buffer) { scope.throwIfAborted(); if (failed || closed) fail('Docker image load stopped before stream completion');
      await new Promise<void>((resolve, reject) => child.stdin.write(part, error => error ? reject(error) : resolve())); },
    async finish() { scope.throwIfAborted(); if (!child.stdin.destroyed) child.stdin.end(); const code = await completion;
      if (failed || scope.aborted || code !== 0) fail('Docker image load completion is unconfirmed'); },
    async stop() { if (!closed) { localAbort.abort(); await completion; } scope.removeEventListener('abort', abort); if (timer) clearTimeout(timer); },
  };
}
async function targetEngine(plan: ImageImportPlan, signal: AbortSignal): Promise<DeploymentEngine> {
  const engine = await observeDeploymentEngine(plan.dockerContext, signal);
  if (engine.id !== plan.expectedEngineId) fail('The selected Docker context points at another daemon'); return engine;
}
async function pinnedPlan(directory: string, sha256: string, signal: AbortSignal) {
  if (!preservationHash(sha256)) fail('An exact attempt SHA-256 is required');
  const raw = await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, signal, true), plan = parse(raw.bytes);
  if (raw.proof.sha256 !== sha256 || !isImageImportPlan(plan)) return fail();
  const requestRaw = await readPreservationFile(path.join(directory, 'request.json'), limits.requestBytes, signal, true), request = parse(requestRaw.bytes);
  if (!equal(requestRaw.proof, plan.request) || !isImageImportRequest(request) || plan.dockerContext !== request.dockerContext || plan.expectedEngineId !== request.expectedEngineId
    || plan.actor !== request.actor || plan.rationale !== request.rationale || plan.installation.manifestSha256 !== request.installation.manifestSha256) fail();
  const checksum = await readPreservationFile(path.join(directory, 'attempt.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== sha256 + '  attempt.json\n') fail();
  return { plan, proof: raw.proof };
}
async function journalSteps(directory: string, plan: ImageImportPlan, attemptSha256: string, result: ImageImportResult | null, signal: AbortSignal) {
  const steps: Array<{ index: number; start: 'recorded' | 'absent' | 'unavailable'; end: 'recorded' | 'absent' | 'unavailable'; consistent: boolean }> = [];
  const { lstat } = await import('node:fs/promises');
  for (let index = 0; index < plan.images.length; index++) {
    signal.throwIfAborted(); const row = result?.rows[index], selected = plan.images[index]; let consistent = true;
    const read = async (kind: 'start' | 'end') => {
      const file = stepFile(directory, index, kind);
      try {
        const raw = await readPreservationFile(file, limits.metadataBytes, signal, true), value = parse(raw.bytes);
        const event = result?.events.find(event => event.file === 'steps/' + String(index).padStart(2, '0') + '-' + kind + '.json');
        if (result && (!event || !equal(event.proof, raw.proof))) consistent = false;
        if (!value || typeof value !== 'object' || !('operationId' in value) || value.operationId !== plan.operationId || !('attemptSha256' in value) || value.attemptSha256 !== attemptSha256) fail();
        if (kind === 'start') {
          if (Object.keys(value).length !== 10 || !('schemaVersion' in value) || value.schemaVersion !== 'sodpub-image-import-start-1' || !('index' in value) || value.index !== index || !('imageId' in value) || value.imageId !== selected.image.id
            || !('sourceArchiveSha256' in value) || value.sourceArchiveSha256 !== selected.sha256 || !('engineId' in value) || value.engineId !== plan.expectedEngineId || !('tags' in value) || value.tags !== 'none'
            || !('estimatedStreamBytes' in value) || !Number.isSafeInteger(value.estimatedStreamBytes) || Number(value.estimatedStreamBytes) < 1024 || Number(value.estimatedStreamBytes) > limits.streamBytes
            || !('at' in value) || typeof value.at !== 'string' || value.at.length > 40 || !Number.isFinite(Date.parse(value.at))) fail();
          if (row && (!row.loadStarted || row.stream && row.stream.bytes !== value.estimatedStreamBytes)) consistent = false;
        } else if (Object.keys(value).length !== 4 || !('schemaVersion' in value) || value.schemaVersion !== 'sodpub-image-import-step-1' || !('row' in value)
          || !value.row || typeof value.row !== 'object' || !('index' in value.row) || value.row.index !== index || !('imageId' in value.row) || value.row.imageId !== selected.image.id || row && !equal(value.row, row)) consistent = false;
        return 'recorded' as const;
      } catch {
        signal.throwIfAborted();
        try { await lstat(file); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 'absent' as const; }
        consistent = false; return 'unavailable' as const;
      }
    };
    const start = await read('start'), end = await read('end');
    if (row && (row.loadStarted && start !== 'recorded' || !row.loadStarted && start !== 'absent' || (row.state !== 'not-attempted' || row.error !== null) && end !== 'recorded')) consistent = false;
    steps.push({ index, start, end, consistent });
  }
  return steps;
}
/** Explicit daemon mutation; no repository tags, retries, rollback, container operations or service startup. */
export async function importInstallationImages(options: { requestFile: string; requestSha256: string; output: string;
  confirmedStopped: boolean; exclusiveImageWriter: boolean; signal: AbortSignal;
  onAttempt?: (value: { directory: string; operationId: string; attemptSha256: string }) => void | Promise<void> }) {
  if (options.confirmedStopped !== true || options.exclusiveImageWriter !== true || !preservationHash(options.requestSha256)) fail('Exact request pin, offline target and exclusive image-writer declarations are required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile);
  const raw = await readPreservationFile(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isImageImportRequest(request)) return fail('Request schema or bytes disagree with the selected pin');
  const installationDirectory = path.resolve(path.dirname(requestFile), request.installation.directory);
  const installation = (await verifyInstallationMaterialization({ directory: installationDirectory, manifestSha256: request.installation.manifestSha256, confirmedStopped: true, signal })).materialization;
  const preservation = (await inspectInstallationPreservation({ directory: path.join(installationDirectory, 'preserved'), manifestSha256: installation.preservation.manifestSha256, signal })).preservation;
  const directory = await reservePreservationOutput(options.output, [requestFile, installationDirectory]); await mkdir(path.join(directory, 'steps'), { mode: 0o700 });
  const plan: ImageImportPlan = { schemaVersion: 'sodpub-image-import-attempt-1', operationId: randomUUID(), startedAt: new Date().toISOString(), version: SODPUB_VERSION,
    collector: { node: process.version, platform: process.platform, arch: process.arch, executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' },
    request: raw.proof, installation: { manifestSha256: request.installation.manifestSha256, materializationId: installation.materializationId, installationId: installation.preservation.installationId },
    dockerContext: request.dockerContext, expectedEngineId: request.expectedEngineId, actor: request.actor, rationale: request.rationale,
    images: preservation.images.map(value => ({ image: value.image, file: 'preserved/' + value.file, sha256: value.archive.sha256 })),
    gaps: installation.gaps, scope: { input: 'pinned-pre-start-installation', images: 'available-recorded-identities-only', tags: 'not-imported', exclusiveImageWriter: true, targetProcessesStopped: true, servicesStarted: false, signature: 'none' } };
  if (!isImageImportPlan(plan)) fail();
  await writePreservationFile(path.join(directory, 'request.json'), raw.bytes);
  const attempt = await writePreservationFile(path.join(directory, 'attempt.json'), json(plan));
  await writePreservationFile(path.join(directory, 'attempt.sha256'), Buffer.from(attempt.sha256 + '  attempt.json\n'));
  const result: ImageImportResult = { schemaVersion: 'sodpub-image-import-result-1', operationId: plan.operationId, finishedAt: plan.startedAt, attempt,
    state: 'incomplete', engineBefore: null, engineAfter: null, rows: plan.images.map((selected, index) => ({ index, imageId: selected.image.id, state: 'not-attempted', before: null, after: null, stream: null, loadStarted: false, cliCompleted: false, error: null })),
    events: [], error: null, tags: 'not-imported', servicesStarted: false };
  try {
    await options.onAttempt?.({ directory, operationId: plan.operationId, attemptSha256: attempt.sha256 });
    result.engineBefore = await targetEngine(plan, signal);
    for (let index = 0; index < plan.images.length; index++) {
      signal.throwIfAborted(); const selected = plan.images[index], row = result.rows[index]; let client: ReturnType<typeof loadClient> | undefined, latePresent = false;
      try {
        await targetEngine(plan, signal);
        const before = await probeDeploymentImage(plan.dockerContext, selected.image.id, signal); row.before = before.image;
        if (before.image) {
          if (!immutableImportedImageMatches(before.image, selected.image)) fail('Existing image metadata disagrees with the selected immutable identity');
          const after = await probeDeploymentImage(plan.dockerContext, selected.image.id, signal); row.after = after.image;
          if (!after.image || !immutableImportedImageMatches(after.image, selected.image)) fail(); row.state = 'already-present';
        } else {
          try {
            row.stream = await streamUntaggedDeploymentImage({ file: path.join(installationDirectory, ...selected.file.split('/')), sha256: selected.sha256, expectedImage: selected.image, signal,
              onReady: async hint => {
                const engine = await targetEngine(plan, signal), last = await probeDeploymentImage(plan.dockerContext, selected.image.id, signal);
                if (last.image) { if (!immutableImportedImageMatches(last.image, selected.image)) fail(); row.before = last.image; row.after = last.image; latePresent = true; fail('Selected image became present; no load was started'); }
                const started = await writePreservationFile(stepFile(directory, index, 'start'), json({ schemaVersion: 'sodpub-image-import-start-1', operationId: plan.operationId, attemptSha256: attempt.sha256,
                  index, imageId: selected.image.id, sourceArchiveSha256: selected.sha256, estimatedStreamBytes: hint.bytes, engineId: engine.id, at: new Date().toISOString(), tags: 'none' }));
                result.events.push({ file: 'steps/' + String(index).padStart(2, '0') + '-start.json', proof: started });
                row.loadStarted = true; client = loadClient(plan.dockerContext, signal);
              }, write: async part => { if (!client) fail('No journaled Docker load client'); await client.write(part); } });
          } catch (error) { if (!latePresent) throw error; }
          if (latePresent) row.state = 'already-present';
          else {
            if (!client) fail(); await client.finish(); row.cliCompleted = true;
            const after = await probeDeploymentImage(plan.dockerContext, selected.image.id, signal); row.after = after.image;
            if (!after.image || !immutableImportedImageMatches(after.image, selected.image)) fail('Loaded image could not be confirmed'); row.state = 'loaded-confirmed';
          }
        }
        await targetEngine(plan, signal);
        const ended = await writePreservationFile(stepFile(directory, index, 'end'), json({ schemaVersion: 'sodpub-image-import-step-1', operationId: plan.operationId, attemptSha256: attempt.sha256, row }));
        result.events.push({ file: 'steps/' + String(index).padStart(2, '0') + '-end.json', proof: ended });
      } catch {
        row.error = errorKind(signal); row.state = row.loadStarted ? 'effect-unconfirmed' : 'not-attempted'; result.error = row.error;
        // A missing end record is itself incomplete evidence. Never overwrite a partial one or repeat the load.
        try { const ended = await writePreservationFile(stepFile(directory, index, 'end'), json({ schemaVersion: 'sodpub-image-import-step-1', operationId: plan.operationId, attemptSha256: attempt.sha256, row }));
          result.events.push({ file: 'steps/' + String(index).padStart(2, '0') + '-end.json', proof: ended }); } catch { /* retain partial journal */ }
        break;
      } finally { await client?.stop(); }
    }
    if (!equal((await readPreservationFile(requestFile, limits.requestBytes, signal)).proof, raw.proof)) fail('Request changed during import');
    result.engineAfter = await targetEngine(plan, signal);
    if (!equal(result.engineBefore, result.engineAfter)) fail('Daemon context changed during import');
    result.state = result.error === null && result.rows.every(row => row.state === 'already-present' || row.state === 'loaded-confirmed') ? 'complete' : 'incomplete';
  } catch { result.error = errorKind(signal); }
  result.finishedAt = new Date().toISOString();
  if (!isImageImportResult(result, plan)) fail('Result contract failed; retain the incomplete import journal');
  const stored = await writePreservationFile(path.join(directory, 'result.json'), json(result));
  await writePreservationFile(path.join(directory, 'result.sha256'), Buffer.from(stored.sha256 + '  result.json\n'));
  return { directory, attemptSha256: attempt.sha256, resultSha256: stored.sha256, plan, result };
}

/** Inspect pinned local records only; no saved paths are opened and no Docker operation occurs. */
export async function inspectImageImportJournal(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  const directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, options.signal);
  let raw;
  try { raw = await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal, true); }
  catch (error) {
    // Filesystem helper normalizes failures; distinguish truly absent result with lstat without treating malformed/unreadable as absent.
    const { lstat } = await import('node:fs/promises');
    try { await lstat(path.join(directory, 'result.json')); } catch (missing) { if ((missing as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined) return { plan: checked.plan, result: null, state: 'no-final-result', resultPin: 'not-provided', attemptSha256: checked.proof.sha256, resultSha256: null, steps: await journalSteps(directory, checked.plan, checked.proof.sha256, null, options.signal) }; }
    throw error;
  }
  const result = parse(raw.bytes);
  if (!isImageImportResult(result, checked.plan) || !equal(result.attempt, checked.proof) || options.resultSha256 !== undefined && (!preservationHash(options.resultSha256) || raw.proof.sha256 !== options.resultSha256)) fail();
  const checksum = await readPreservationFile(path.join(directory, 'result.sha256'), 128, options.signal, true);
  if (checksum.bytes.toString('utf8') !== raw.proof.sha256 + '  result.json\n') fail();
  const steps = await journalSteps(directory, checked.plan, checked.proof.sha256, result, options.signal);
  if (result.state === 'complete' && steps.some(step => !step.consistent)) fail('Completed import has incomplete step evidence');
  if (!equal((await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, options.signal)).proof, checked.proof)
    || !equal((await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal)).proof, raw.proof)) fail('Journal changed during inspection');
  return { plan: checked.plan, result, state: 'recorded-result', resultPin: options.resultSha256 ? 'matched' : 'not-provided', attemptSha256: checked.proof.sha256, resultSha256: raw.proof.sha256, steps };
}
/** Fresh selected daemon observations never rewrite an old incomplete import result or issue another load. */
export async function observeImageImport(options: { directory: string; attemptSha256: string; output: string; signal: AbortSignal }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, signal), plan = checked.plan;
  const output = await reservePreservationOutput(options.output, [directory]);
  const rows: Array<{ imageId: string; state: 'matched' | 'different' | 'not-listed' | 'unavailable'; image: ImageImportRow['after'] }> = [];
  let before: DeploymentEngine | null = null, after: DeploymentEngine | null = null, error: 'unavailable' | 'interrupted' | null = null;
  try {
    before = await targetEngine(plan, signal);
    for (const selected of plan.images) {
      signal.throwIfAborted();
      try { const found = await probeDeploymentImage(plan.dockerContext, selected.image.id, signal); rows.push({ imageId: selected.image.id, state: found.image ? immutableImportedImageMatches(found.image, selected.image) ? 'matched' : 'different' : 'not-listed', image: found.image }); }
      catch { rows.push({ imageId: selected.image.id, state: 'unavailable', image: null }); }
    }
    after = await targetEngine(plan, signal); if (!equal(before, after)) fail();
  } catch { error = errorKind(signal); }
  const value = { schemaVersion: 'sodpub-image-import-observation-1', observationId: randomUUID(), observedAt: new Date().toISOString(), operationId: plan.operationId, attempt: checked.proof,
    engineBefore: before, engineAfter: after, engineStable: before !== null && after !== null && equal(before, after), expectedImages: plan.images.length,
    allSelectedMatched: error === null && before !== null && after !== null && equal(before, after) && rows.length === plan.images.length && rows.every(row => row.state === 'matched'), rows, error, originalGaps: plan.gaps,
    scope: 'current-selected-image-responses-only; original-import-outcome-unchanged; no-load-or-service-start' };
  const stored = await writePreservationFile(path.join(output, 'observation.json'), json(value));
  return { directory: output, sha256: stored.sha256, observation: value };
}
