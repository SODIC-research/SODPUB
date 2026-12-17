import path from 'node:path';
import { lstat } from 'node:fs/promises';
import { DEPLOYMENT_REPLACEMENT_LIMITS as limits, SEMANTIC_REPLAY_LIMITS, isDeploymentReplacementRequest, isDeploymentReplacementAttempt,
  isDeploymentReplacementAdmission, isDeploymentReplacementBoundary, isDeploymentReplacementResult, isDeploymentReplacementCheck, isContainerDataPass,
  isSemanticSoftware, semanticSoftwareContent, preservationHash, apiDataSnapshotRevisionInput, workbenchDraftJson, deploymentReplacementCapacity,deploymentReplacementLimits,containerDataCapacity, isDeploymentStartupRequest, isDeploymentEngine, isStartupResources, SODPUB_VERSION, type PreservationProof } from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeFile, runtimeTopEntries, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { inspectDeploymentStartup, inspectDeploymentStartupPlan } from './deploymentStartup.js';
import { containerDataHistoryInventory } from './containerDataHistory.js';
import { readContainerDataPhase } from './containerDataSnapshot.js';
import { readReplacementOrigin, bindReplacementCandidate, REPLACEMENT_CANDIDATE_FILES,replacementCandidateFiles, replacementFail as fail,
  replacementSame as same, replacementProof as proof, type ReplacementCandidateRecords } from './deploymentReplacementData.js';

type Origin = Awaited<ReturnType<typeof readReplacementOrigin>>;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
async function inspectCheck(directory: string, phase: 'initial' | 'final', replacementId: string, expected: PreservationProof, origin: Origin, signal: AbortSignal) {
  const root = path.join(directory, 'checks', phase), raw = await runtimeJson(path.join(root, 'check.json'), signal, limits.metadataBytes), check = raw.value;
  if (!same(proof(raw), expected) || !isDeploymentReplacementCheck(check) || deploymentReplacementCapacity(check)!==origin.capacity||check.phase !== phase || check.replacementId !== replacementId) fail();
  const passRaw = await runtimeJson(path.join(root, 'pass.json'), signal, deploymentReplacementLimits(origin.capacity).dataBytes), pass = passRaw.value;
  if (!same(proof(passRaw), check.pass) || !isContainerDataPass(pass) || containerDataCapacity(pass)!==origin.capacity || pass.revision !== hash(workbenchDraftJson(apiDataSnapshotRevisionInput(pass.inventory,origin.capacity)))
    || pass.revision !== origin.origin.dataRevision || !same(pass.inventory, origin.pass.inventory)) fail();
  for (const observation of check.observations) {
    const view = await readContainerDataPhase(path.join(root, observation.phase), origin.attempt, observation.proof, observation.setting, signal);
    if (!same(view, origin.baseline)) fail();
  }
  return { phase, proof: expected, currentAtExecution: 'retained-observations-only', contentRevision: pass.revision };
}
/** Historical first-start admission, independently of later result bytes. Does not reopen the candidate data directory. */
export async function readReplacementAdmissionPrefix(options: { directory: string; attemptSha256?: string; signal: AbortSignal }) {
  const directory = await runtimeDirectory(options.directory), signal = options.signal;
  const required = ['replacement-request.json', 'replacement-attempt.json', 'replacement-admission.json', 'replacement-boundary.json', 'controller-software.json', 'child.json'];
  const optional = ['replacement-result.json', 'replacement-result.sha256'], dirs = ['origin', 'candidate', 'checks', 'run'];
  for (const e of await runtimeTopEntries(directory, 12)) if (e.isSymbolicLink() || (dirs.includes(e.name) ? !e.isDirectory() : ![...required, ...optional].includes(e.name) || !e.isFile())) fail();
  const read = (file: string, maximum: number = limits.metadataBytes) => runtimeJson(path.join(directory, ...file.split('/')), signal, maximum);
  const a = await read('replacement-attempt.json'), attempt = a.value, r = await read('replacement-request.json', limits.requestBytes), request = r.value;
  if (options.attemptSha256 !== undefined && a.sha256 !== options.attemptSha256 || !isDeploymentReplacementAttempt(attempt) || attempt.version !== SODPUB_VERSION
    || !isDeploymentReplacementRequest(request) || !same(attempt.request, proof(r)) || attempt.replacementId !== request.replacementId || attempt.actor !== request.actor || attempt.rationale !== request.rationale
    || path.resolve(attempt.requestBase, request.capture.directory) !== attempt.paths.capture || path.resolve(attempt.requestBase, request.candidate.startupRequestFile) !== attempt.paths.startupRequest) fail();
  const softwareRaw = await read('controller-software.json', SEMANTIC_REPLAY_LIMITS.softwareJsonBytes), software = softwareRaw.value;
  if (!same(proof(softwareRaw), attempt.software.proof) || !isSemanticSoftware(software) || software.identitySha256 !== attempt.software.identitySha256 || hash(semanticSoftwareContent(software)) !== software.identitySha256) fail();
  const ar = await read('replacement-admission.json'), admission = ar.value, br = await read('replacement-boundary.json'), boundary = br.value;
  if (!isDeploymentReplacementAdmission(admission) || admission.replacementId !== attempt.replacementId || !same(admission.attempt, proof(a))
    || !isDeploymentReplacementBoundary(boundary) || boundary.replacementId !== attempt.replacementId || !same(boundary.attempt, proof(a)) || !same(boundary.admission, proof(ar))) fail();
  const capacity=deploymentReplacementCapacity(admission);
  const origin = await readReplacementOrigin(path.join(directory, 'origin'), request.capture, signal);
  if (!same(origin.origin, admission.origin) || !same(proof(origin.attemptRaw), admission.proofs.captureAttempt) || !same(proof(origin.resultRaw), admission.proofs.captureResult) || !same(proof(origin.manifestRaw), admission.proofs.snapshot)) fail();
  const records = {} as ReplacementCandidateRecords;
  for (const [key, [file, maximum]] of Object.entries(replacementCandidateFiles(capacity))) {
    const raw = await read('candidate/' + file, maximum); records[key as keyof ReplacementCandidateRecords] = raw;
    if (!same(proof(raw), admission.proofs[key as keyof ReplacementCandidateRecords])) fail();
  }
  const candidate = bindReplacementCandidate(records, attempt.paths, origin.origin, origin.pass.inventory,origin.capacity,capacity), start = records.startupRequest.value;
  if (!isDeploymentStartupRequest(start) || start.actor !== attempt.actor || start.rationale !== attempt.rationale || records.startupRequest.sha256 !== request.candidate.startupRequestSha256 || !same(candidate, admission.candidate)) fail();
  await inspectCheck(directory, 'initial', attempt.replacementId, admission.proofs.initialCheck, origin, signal);
  await inspectCheck(directory, 'final', attempt.replacementId, boundary.finalCheck, origin, signal);
  const child = await read('child.json'); if (!same(child.value, { ...boundary.child, resultSha256: null })) fail();
  const startup = await inspectDeploymentStartupPlan({ directory: path.join(directory, 'run'), attemptSha256: boundary.child.attemptSha256, signal }), plan = startup.plan;
  if (plan.operationId !== boundary.child.operationId || plan.projectName !== candidate.projectName || plan.dockerContext !== origin.origin.dockerContext || plan.expectedEngineId !== origin.origin.expectedEngineId
    || plan.runtime.manifestSha256 !== records.runtime.sha256 || plan.runtime.requestSha256 !== records.runtimeRequest.sha256 || plan.runtime.runtimeId !== candidate.runtimeId
    || plan.runtime.installationId !== candidate.installationId || !same(plan.request, proof(records.startupRequest))) fail();
  const wr = await read('run/write-start.json'), write = wr.value;
  if (!object(write) || Object.keys(write).length !== 8 || write.schemaVersion !== 'sodpub-deployment-startup-write-1' || write.operationId !== plan.operationId || write.attemptSha256 !== startup.proof.sha256
    || typeof write.at !== 'string' || !Number.isFinite(Date.parse(write.at)) || !isDeploymentEngine(write.engine) || write.engine.id !== plan.expectedEngineId || !isStartupResources(write.project)
    || write.project.containers.length || write.project.networks.length || write.project.volumes.length || !same(write.compose, plan.compose) || !same(write.emptyEnvironment, plan.emptyEnvironment)) fail();
  const files: Array<{ path: string; bytes: number; sha256: string }> = [];
  for (const file of [...required, ...optional]) {
    try { await lstat(path.join(directory, file)); } catch (e) { if (optional.includes(file) && (e as NodeJS.ErrnoException).code === 'ENOENT') continue; throw e; }
    const raw = await runtimeFile(path.join(directory, file), signal, { maximum: file === 'controller-software.json' ? SEMANTIC_REPLAY_LIMITS.softwareJsonBytes : limits.metadataBytes }); files.push({ path: file, ...proof(raw) });
  }
  const checks = await containerDataHistoryInventory(path.join(directory, 'checks'), signal,origin.capacity), run = await containerDataHistoryInventory(path.join(directory, 'run'), signal);
  const selection = { schemaVersion: 'sodpub-replacement-admission-prefix-1', attemptSha256: a.sha256, admissionSha256: ar.sha256, boundarySha256: br.sha256,
    startupAttemptSha256: startup.proof.sha256, writeBoundarySha256: wr.sha256, files, checks, run,
    candidateFiles: Object.entries(replacementCandidateFiles(capacity)).map(([key, [file]]) => ({ path: file, ...proof(records[key as keyof ReplacementCandidateRecords]) })),
    origin: origin.origin, scope: 'historical-initial-and-final-admission-plus-possible-start-not-command-completion-or-current-data' };
  return { directory, attempt, request, admission, boundary, origin, records, candidate, startup, selection, revision: hash(workbenchDraftJson(selection)) };
}
/** Local retained-history inspection only. Never opens embedded source paths or calls a daemon/start/stop/ownership command. */
export async function inspectDeploymentReplacement(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  if (!preservationHash(options.attemptSha256) || options.resultSha256 !== undefined && !preservationHash(options.resultSha256)) fail();
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), directory = await runtimeDirectory(options.directory);
  const files = ['replacement-request.json', 'replacement-attempt.json', 'replacement-admission.json', 'replacement-boundary.json', 'replacement-result.json', 'replacement-result.sha256', 'controller-software.json', 'child.json'];
  const dirs = ['origin', 'candidate', 'checks', 'run'];
  for (const entry of await runtimeTopEntries(directory, 12)) if (entry.isSymbolicLink() || (dirs.includes(entry.name) ? !entry.isDirectory() : !files.includes(entry.name) || !entry.isFile())) fail();
  const read = (file: string, maximum: number = limits.metadataBytes) => runtimeJson(path.join(directory, ...file.split('/')), signal, maximum);
  const a = await read('replacement-attempt.json'), attempt = a.value, r = await read('replacement-request.json', limits.requestBytes), request = r.value;
  if (a.sha256 !== options.attemptSha256 || !isDeploymentReplacementAttempt(attempt) || !isDeploymentReplacementRequest(request) || !same(attempt.request, proof(r))
    || attempt.replacementId !== request.replacementId || attempt.actor !== request.actor || attempt.rationale !== request.rationale
    || path.resolve(attempt.requestBase, request.capture.directory) !== attempt.paths.capture || path.resolve(attempt.requestBase, request.candidate.startupRequestFile) !== attempt.paths.startupRequest) fail();
  const softwareRaw = await read('controller-software.json', SEMANTIC_REPLAY_LIMITS.softwareJsonBytes), software = softwareRaw.value;
  if (!same(proof(softwareRaw), attempt.software.proof) || !isSemanticSoftware(software) || software.identitySha256 !== attempt.software.identitySha256
    || hash(semanticSoftwareContent(software)) !== software.identitySha256) fail();
  const base = { schemaVersion: 'sodpub-deployment-replacement-inspection-1', directory, replacementId: attempt.replacementId, attemptSha256: a.sha256,
    scope: { originalPaths: 'not-opened', daemon: 'not-observed', currentReadiness: 'not-observed', processes: 'no-action', signature: 'none', partialUnreferencedFiles: 'not-verified' } };
  try { await lstat(path.join(directory, 'replacement-result.json')); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined) return { ...base, state: 'no-final-result', verified: 'request-attempt-controller-only' }; throw error;
  }
  const rr = await read('replacement-result.json'), result = rr.value;
  if (!isDeploymentReplacementResult(result) || result.replacementId !== attempt.replacementId || !same(result.attempt, proof(a))
    || options.resultSha256 !== undefined && rr.sha256 !== options.resultSha256) fail();
  const checksum = await runtimeFile(path.join(directory, 'replacement-result.sha256'), signal, { maximum: 128, retain: true });
  if (checksum.data?.toString('utf8') !== rr.sha256 + '  replacement-result.json\n') fail();
  const resultPin = options.resultSha256 ? 'matched' : 'not-provided';
  if (!result.admission) return { ...base, resultSha256: rr.sha256, resultPin, state: result.state, effect: result.effect, verified: 'request-attempt-controller-result-only' };
  const admissionRaw = await read('replacement-admission.json'), admission = admissionRaw.value;
  if (!same(proof(admissionRaw), result.admission) || !isDeploymentReplacementAdmission(admission) || admission.replacementId !== attempt.replacementId || !same(admission.attempt, proof(a))) fail();
  const capacity=deploymentReplacementCapacity(admission);
  const origin = await readReplacementOrigin(path.join(directory, 'origin'), request.capture, signal);
  if (origin.attempt.version !== attempt.version || !same(origin.origin, admission.origin) || !same(proof(origin.attemptRaw), admission.proofs.captureAttempt)
    || !same(proof(origin.resultRaw), admission.proofs.captureResult) || !same(proof(origin.manifestRaw), admission.proofs.snapshot)) fail();
  const records = {} as ReplacementCandidateRecords;
  for (const [key, [file, maximum]] of Object.entries(replacementCandidateFiles(capacity))) {
    const value = await read('candidate/' + file, maximum); records[key as keyof ReplacementCandidateRecords] = value;
    if (!same(proof(value), admission.proofs[key as keyof ReplacementCandidateRecords])) fail();
  }
  const candidate = bindReplacementCandidate(records, attempt.paths, origin.origin, origin.pass.inventory,origin.capacity,capacity);
  const start = records.startupRequest.value;
  if (!isDeploymentStartupRequest(start) || start.actor !== attempt.actor || start.rationale !== attempt.rationale
    || records.startupRequest.sha256 !== request.candidate.startupRequestSha256 || !same(candidate, admission.candidate)) fail();
  const checks = [await inspectCheck(directory, 'initial', attempt.replacementId, admission.proofs.initialCheck, origin, signal)];
  let boundary = null;
  if (result.boundary) {
    const raw = await read('replacement-boundary.json'), value = raw.value;
    if (!same(proof(raw), result.boundary) || !isDeploymentReplacementBoundary(value) || value.replacementId !== attempt.replacementId
      || !same(value.attempt, proof(a)) || !same(value.admission, result.admission) || !result.child
      || value.child.operationId !== result.child.operationId || value.child.attemptSha256 !== result.child.attemptSha256) fail();
    checks.push(await inspectCheck(directory, 'final', attempt.replacementId, value.finalCheck, origin, signal)); boundary = value;
  }
  let child = null;
  if (result.child) {
    const childRaw = await read('child.json');
    if (!same(childRaw.value, { ...result.child, resultSha256: null })) fail();
    child = await inspectDeploymentStartup({ directory: path.join(directory, 'run'), attemptSha256: result.child.attemptSha256,
      resultSha256: result.child.resultSha256 ?? undefined, signal });
    if (child.plan.operationId !== result.child.operationId || child.plan.projectName !== candidate.projectName || child.plan.dockerContext !== origin.origin.dockerContext
      || child.plan.expectedEngineId !== origin.origin.expectedEngineId || child.plan.runtime.manifestSha256 !== records.runtime.sha256
      || child.plan.runtime.requestSha256 !== records.runtimeRequest.sha256 || child.plan.runtime.runtimeId !== candidate.runtimeId || child.plan.runtime.installationId !== candidate.installationId
      || !same(child.plan.request, proof(records.startupRequest))) fail();
    if (child.result?.writeBoundary && !boundary || result.effect === 'command-completed' && (!child.result?.cliCompleted || !result.child.resultSha256)
      || result.state === 'candidate-started-observed' && child.result?.state !== 'started-observed') fail();
  }
  return { ...base,...(capacity==='research'?{schemaVersion:'sodpub-deployment-replacement-inspection-2',capacity}:{}), resultSha256: rr.sha256, resultPin, state: result.state, effect: result.effect, origin: origin.origin, candidate, checks,
    child: child ? { operationId: child.plan.operationId, state: child.result?.state ?? 'no-final-result', resultPin: child.resultPin } : null,
    verified: 'selected-origin-snapshot-payload-candidate-data-inventory-bindings-and-child-history' };
}
