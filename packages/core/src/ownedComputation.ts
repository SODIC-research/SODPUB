import { fork } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CsvInputError } from './csvDialect.js';
import { ReviewValidationError } from './reviewDecisions.js';
import { INITIAL_COMPUTATION_PROTOCOL } from './initialComputationProtocol.js';
import { SEMANTIC_COMPUTATION_PROTOCOL } from './semanticComputationProtocol.js';
import { OWNED_COMPUTATION_LIMITS, ownedComputationFrame, type OwnedComputationRuntime, type OwnedComputationObservation, type OwnedComputationFrame, type OwnedComputationFailure } from './ownedComputationProtocol.js';
import type { RunLogEntry } from './types.js';

type Options<R extends object> = {
  entry: 'initial' | 'semantic'; protocol: string; controllerId: string; coreSha256: string;
  request: (runtime: OwnedComputationRuntime) => OwnedComputationFrame;
  onLifecycle: (observation: OwnedComputationObservation) => Promise<void>;
  onCheckpoint?: () => void | Promise<void>; onProgress?: (entry: RunLogEntry) => void | Promise<void>;
  validateResult: (result: unknown) => R;
};
const entries = { initial: { file: './initialComputationChild.js', protocol: INITIAL_COMPUTATION_PROTOCOL }, semantic: { file: './semanticComputationChild.js', protocol: SEMANTIC_COMPUTATION_PROTOCOL } } as const;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** Selected on-disk compiled core bytes; not an attestation of loaded code or dependency/OS closure. */
export async function ownedComputationCodeSha256(): Promise<string> {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const rows: [string, number, string][] = [];
  const visit = async (directory: string): Promise<void> => {
    for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink() || !entry.isDirectory() && !entry.isFile()) throw new Error('Compiled core requires a regular directory tree.');
      if (entry.isDirectory()) await visit(file);
      else if (entry.name.endsWith('.js') && !entry.name.endsWith('.test.js')) {
        const bytes = await readFile(file);
        rows.push([path.relative(root, file).split(path.sep).join('/'), bytes.length, createHash('sha256').update(bytes).digest('hex')]);
      }
    }
  };
  await visit(root);
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

/** The caller keeps its original ownership/locks until actual child close and all lifecycle writes. */
export async function runOwnedComputation<R extends object>(options: Options<R>): Promise<R> {
  const entry = entries[options.entry];
  if (!['initial', 'semantic'].includes(options.entry) || !entry || options.protocol !== entry.protocol) throw new Error('A fixed supported owned computation entry/protocol is required.');
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(options.controllerId)) throw new Error('Exact computation controller identity required.');
  if (!/^[a-f0-9]{64}$/.test(options.coreSha256)) throw new Error('Expected compiled core fingerprint required.');
  const requestId = randomUUID(), { onProgress, onCheckpoint } = options;
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => ![
    'NODE_OPTIONS', 'NODE_CHANNEL_FD', 'NODE_CHANNEL_SERIALIZATION_MODE', 'SODPUB_DEVELOPMENT_SESSION'
  ].includes(name.toUpperCase())));
  const child = fork(fileURLToPath(new URL(entry.file, import.meta.url)), [requestId], {
    execPath: process.execPath, execArgv: ['--max-old-space-size=' + OWNED_COMPUTATION_LIMITS.heapMb],
    env, serialization: 'advanced', detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe', 'ipc']
  });

  return new Promise<R>((resolve, reject) => {
    let failed = false, failure: Error | undefined, ready = false, dispatched = false, closed = false, resultSeen = false;
    let result: R | undefined, resultFailure: OwnedComputationFailure | undefined;
    let observation: OwnedComputationObservation | undefined, sequence = 0, pendingCalls = 0;
    let serial = Promise.resolve(), stderrBytes = 0, tail = Buffer.alloc(0);
    const stderrHash = createHash('sha256');
    const fail = (error: unknown) => {
      if (!failed) { failed = true; failure = error instanceof Error ? error : new Error('Owned computation control failed.'); }
    };
    const disconnect = () => { if (child.connected) { try { child.disconnect(); } catch (error) { fail(error); } } };
    const send = (value: OwnedComputationFrame) => new Promise<void>((done, denied) => {
      if (!child.connected) { denied(new Error('Computation IPC channel is closed.')); return; }
      child.send(value, error => error ? denied(error) : done());
    });
    const frame = (type: string, extra: Record<string, unknown> = {}): OwnedComputationFrame => ({ protocol: options.protocol, requestId, type, ...extra });
    const enqueue = (task: () => Promise<void>) => { serial = serial.then(task).catch(error => { fail(error); disconnect(); }); };
    const startup = setTimeout(() => { fail(new Error('Computation process did not become ready within its startup deadline.')); disconnect(); }, OWNED_COMPUTATION_LIMITS.startupMs);

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrBytes += chunk.length; stderrHash.update(chunk);
      tail = Buffer.from(Buffer.concat([tail, chunk]).subarray(-OWNED_COMPUTATION_LIMITS.stderrTailBytes));
    });
    child.once('spawn', () => {
      if (!child.pid) { fail(new Error('Computation process has no observed PID.')); disconnect(); return; }
      observation = { protocol: options.protocol, requestId, controllerId: options.controllerId, coreSha256: options.coreSha256, pid: child.pid, parentPid: process.pid,
        heapMb: OWNED_COMPUTATION_LIMITS.heapMb, phase: 'spawned', startedAt: new Date().toISOString() };
      const spawned = observation;
      enqueue(() => options.onLifecycle(spawned));
    });
    child.on('message', (value: unknown) => {
      if (closed || !ownedComputationFrame(value, options.protocol, requestId)) { fail(new Error('Unexpected computation message.')); disconnect(); return; }
      if (value.type === 'ready') {
        if (ready || resultSeen || !observation || value.pid !== child.pid) { fail(new Error('Invalid computation readiness.')); disconnect(); return; }
        if (value.nodeVersion !== process.version || value.platform !== process.platform || value.arch !== process.arch
          || JSON.stringify(value.execArgv) !== JSON.stringify(['--max-old-space-size=' + OWNED_COMPUTATION_LIMITS.heapMb])) {
          fail(new Error('Computation interpreter does not match its controller configuration.')); disconnect(); return;
        }
        ready = true; clearTimeout(startup);
        const readyAt = new Date().toISOString();
        enqueue(async () => {
          if (failed || closed || !observation) { disconnect(); return; }
          observation = { ...observation, phase: 'running', readyAt };
          await options.onLifecycle(observation);
          const runtime = { protocol: options.protocol, requestId, controllerId: options.controllerId, coreSha256: options.coreSha256, pid: observation.pid, parentPid: process.pid, heapMb: OWNED_COMPUTATION_LIMITS.heapMb };
          const request = options.request(runtime);
          if (!ownedComputationFrame(request, options.protocol, requestId) || request.type !== 'run') throw new Error('Exact owned computation dispatch required.');
          dispatched = true;
          await send(request);
        });
        return;
      }
      if (!ready || !dispatched || resultSeen) { fail(new Error('Computation message is outside its active request.')); disconnect(); return; }
      if (value.type === 'callback') {
        if (value.kind === 'checkpoint' && !onCheckpoint || value.kind === 'progress' && !onProgress) { fail(new Error('Callbacks are not admitted for this computation.')); disconnect(); return; }
        if (!Number.isSafeInteger(value.id) || Number(value.id) !== ++sequence || (value.kind !== 'checkpoint' && value.kind !== 'progress')
          || pendingCalls >= OWNED_COMPUTATION_LIMITS.callbacks) { fail(new Error('Invalid computation callback.')); disconnect(); return; }
        try { if (Buffer.byteLength(JSON.stringify(value)) > OWNED_COMPUTATION_LIMITS.progressBytes) throw new Error('Oversized computation callback.'); }
        catch (error) { fail(error); disconnect(); return; }
        const entry = value.entry;
        if (value.kind === 'progress' && (!object(entry) || typeof entry.step !== 'string'
          || typeof entry.status !== 'string' || !['started', 'completed', 'failed'].includes(entry.status) || typeof entry.timestamp !== 'string' || !Number.isFinite(Date.parse(entry.timestamp)))) {
          fail(new Error('Invalid computation progress entry.')); disconnect(); return;
        }
        pendingCalls++;
        enqueue(async () => {
          try {
            if (!failed) {
              try { if (value.kind === 'checkpoint') await onCheckpoint?.(); else await onProgress?.(entry as RunLogEntry); }
              catch (error) { fail(error); }
            }
            await send(frame('reply', { id: value.id, ok: !failed }));
          } finally { pendingCalls--; }
        });
        return;
      }
      if (value.type !== 'result' || typeof value.ok !== 'boolean') { fail(new Error('Invalid computation result message.')); disconnect(); return; }
      resultSeen = true;
      if (value.ok) {
        if (!object(value.result)) { fail(new Error('Missing computation result.')); return; }
        result = value.result as R;
      } else if (object(value.error) && ['csv', 'review', 'other'].includes(String(value.error.kind)) && typeof value.error.message === 'string' && value.error.message.length <= 2000) {
        resultFailure = value.error as OwnedComputationFailure;
      } else fail(new Error('Invalid computation failure.'));
    });
    child.on('error', error => { fail(error); disconnect(); });
    child.once('disconnect', () => { if (!resultSeen) fail(new Error('Computation IPC closed before its result.')); });
    child.once('close', (exitCode, signal) => {
      closed = true; clearTimeout(startup);
      // Finish all acknowledged parent writes, then record actual close before releasing the caller's lock.
      void serial.then(async () => {
        if (observation) {
          observation = { ...observation, phase: 'exited', exitedAt: new Date().toISOString(), exitCode, signal,
            stderr: { bytes: stderrBytes, sha256: stderrHash.digest('hex'), tailBase64: tail.toString('base64'), truncated: stderrBytes > OWNED_COMPUTATION_LIMITS.stderrTailBytes } };
          try { await options.onLifecycle(observation); } catch (error) { fail(error); }
        }
        if (failed) { reject(failure); return; }
        if (resultFailure) {
          if (exitCode !== 1 || signal !== null) { reject(new Error('Computation process ended abnormally after reporting a failure.')); return; }
          reject(resultFailure.kind === 'csv' ? new CsvInputError(resultFailure.message)
            : resultFailure.kind === 'review' ? new ReviewValidationError(resultFailure.message) : new Error(resultFailure.message)); return;
        }
        if (exitCode !== 0 || signal !== null || !resultSeen || !result || pendingCalls) { reject(new Error('Computation process closed without a successful complete result.')); return; }
        try { resolve(options.validateResult(result)); } catch (error) { reject(error); }
      }, error => reject(error));
    });
  });
}
