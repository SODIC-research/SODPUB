import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { SEMANTIC_ADMISSION_LIMITS, SEMANTIC_COMPUTATION_PROTOCOL, SemanticComputationAdmissionError,
  type SemanticComputationMethod, type SemanticComputationQueueStatus, type SemanticComputationProcess, type OwnedComputationObservation } from '@sodpub/core';

type Waiting = { id: string; method: SemanticComputationMethod; enqueuedAt: string; deadline: number; timer: ReturnType<typeof setTimeout>;
  calculate: (observe: (value: OwnedComputationObservation) => Promise<void>) => Promise<unknown>;
  resolve: (value: unknown) => void; reject: (error: unknown) => void };

/** Process-local calculation admission; callers retain their complete original domain lock scope. */
export function createSemanticComputationAdmission(identity: { controllerId: string; coreSha256: string }) {
  const waiting: Waiting[] = [];
  let active: SemanticComputationQueueStatus['active'] = null;
  let lastCompletion: SemanticComputationQueueStatus['lastCompletion'] = null, lastRejection: SemanticComputationQueueStatus['lastRejection'] = null;
  const counters = { submitted: 0, started: 0, succeeded: 0, failed: 0, rejected: 0 };
  const reject = (job: Pick<Waiting, 'method' | 'reject'>, code: 'semantic-computation-queue-full' | 'semantic-computation-queue-timeout') => {
    counters.rejected++; lastRejection = { method: job.method, at: new Date().toISOString(), code };
    job.reject(new SemanticComputationAdmissionError(code));
  };
  const observe = async (id: string, value: OwnedComputationObservation) => {
    if (!active || active.id !== id || value.protocol !== SEMANTIC_COMPUTATION_PROTOCOL || value.controllerId !== identity.controllerId
      || value.coreSha256 !== identity.coreSha256 || value.parentPid !== process.pid) throw new Error('Semantic calculation observation changed its admission/runtime binding.');
    if (value.phase !== 'spawned' && (!active.process || active.process.requestId !== value.requestId || active.process.pid !== value.pid)
      || value.phase === 'spawned' && active.process !== null) throw new Error('Semantic calculation changed its observed child process.');
    const publicProcess: SemanticComputationProcess = { requestId: value.requestId, pid: value.pid, phase: value.phase, startedAt: value.startedAt,
      ...(value.readyAt === undefined ? {} : { readyAt: value.readyAt }), ...(value.exitedAt === undefined ? {} : { exitedAt: value.exitedAt }),
      ...(value.exitCode === undefined ? {} : { exitCode: value.exitCode }), ...(value.signal === undefined ? {} : { signal: value.signal }) };
    active.process = publicProcess; // Explicit projection excludes stderr, input values, environment and unknown fields.
  };
  const dispatch = () => {
    if (active) return;
    let job: Waiting | undefined;
    while ((job = waiting.shift())) {
      clearTimeout(job.timer);
      if (performance.now() >= job.deadline) { reject(job, 'semantic-computation-queue-timeout'); continue; }
      const selected = job;
      active = { id: selected.id, method: selected.method, enqueuedAt: selected.enqueuedAt, startedAt: new Date().toISOString(), process: null };
      counters.started++;
      const finish = (outcome: 'succeeded' | 'failed') => {
        if (!active || active.id !== selected.id) throw new Error('Semantic calculation lost its active slot.');
        lastCompletion = { id: selected.id, method: selected.method, finishedAt: new Date().toISOString(), outcome, process: active.process };
        counters[outcome === 'succeeded' ? 'succeeded' : 'failed']++; active = null;
      };
      void Promise.resolve().then(() => selected.calculate(value => observe(selected.id, value))).then(
        value => { finish('succeeded'); selected.resolve(value); dispatch(); },
        error => { finish('failed'); selected.reject(error); dispatch(); }
      );
      return;
    }
  };
  return {
    schedule<T>(method: SemanticComputationMethod, calculate: (observe: (value: OwnedComputationObservation) => Promise<void>) => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, denied) => {
        if (waiting.length >= SEMANTIC_ADMISSION_LIMITS.waiting) { counters.submitted++; reject({ method, reject: denied }, 'semantic-computation-queue-full'); return; }
        const id = randomUUID();
        const job: Waiting = { id, method, enqueuedAt: new Date().toISOString(), deadline: performance.now() + SEMANTIC_ADMISSION_LIMITS.waitingMs,
          timer: setTimeout(() => {
            const index = waiting.findIndex(value => value.id === id);
            if (index >= 0) { const [expired] = waiting.splice(index, 1); reject(expired!, 'semantic-computation-queue-timeout'); dispatch(); }
          }, SEMANTIC_ADMISSION_LIMITS.waitingMs),
          calculate, resolve: value => resolve(value as T), reject: denied };
        counters.submitted++; waiting.push(job); dispatch();
      });
    },
    snapshot(): SemanticComputationQueueStatus {
      const project = (value: SemanticComputationProcess | null) => value ? { ...value } : null;
      return { schemaVersion: 'sodpub-semantic-admission-1', observedAt: new Date().toISOString(), controllerId: identity.controllerId, coreSha256: identity.coreSha256, parentPid: process.pid,
        limits: { ...SEMANTIC_ADMISSION_LIMITS }, queued: waiting.length, oldestQueuedAt: waiting[0]?.enqueuedAt ?? null,
        active: active ? { ...active, process: project(active.process) } : null, counters: { ...counters },
        lastCompletion: lastCompletion ? { ...lastCompletion, process: project(lastCompletion.process) } : null,
        lastRejection: lastRejection ? { ...lastRejection } : null };
    }
  };
}

/** Admission denial says nothing about earlier parent/portal effects; never automatically retry an action. */
export function sendSemanticComputationAdmissionFailure(error: unknown, response: Response): boolean {
  if (!(error instanceof SemanticComputationAdmissionError)) return false;
  if (!response.headersSent && !response.destroyed) response.status(503).json({ error: error.message, code: error.code });
  return true;
}
