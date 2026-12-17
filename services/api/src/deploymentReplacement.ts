import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { SODPUB_VERSION, DEPLOYMENT_REPLACEMENT_LIMITS as limits, DEPLOYMENT_REPLACEMENT_SCOPE as scope, SEMANTIC_REPLAY_LIMITS,
  isDeploymentReplacementRequest, isDeploymentReplacementAttempt, isDeploymentReplacementAdmission, isDeploymentReplacementCheck, isDeploymentReplacementBoundary,
  isDeploymentReplacementResult, isDeploymentStartupRequest, isInstallationRuntimeRequest, isDeploymentStartupPlan,
  deploymentReplacementLimits,isContainerDataPass,containerDataCapacity,
  preservationHash, type DeploymentReplacementPaths, type DeploymentReplacementAttempt, type DeploymentReplacementAdmission,
  type DeploymentReplacementCheckLegacy,type DeploymentReplacementAdmissionLegacy,type DeploymentReplacementCheck, type DeploymentReplacementBoundary, type DeploymentReplacementResult, type PreservationProof } from '@sodpub/core';
import { observeDeploymentApiDataSetting } from '../../../packages/core/dist/deploymentDocker.js';
import { startDeployment, assertStartupOutputDisjoint } from './deploymentStartup.js';
import { observeDeploymentLifecycle } from './deploymentLifecycle.js';
import { streamContainerApiData } from './containerDataDocker.js';
import { readContainerDataPhase } from './containerDataSnapshot.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { runtimeJson, runtimeDirectory, runtimeNoClaims, runtimeEncode as encode } from './nodeRuntimeFiles.js';
import { reservePreservationOutput, writePreservationFile, readPreservationFile } from './installationPreservationFiles.js';
import { readReplacementOrigin, copyReplacementOrigin, readReplacementCandidate, REPLACEMENT_CANDIDATE_FILES, replacementCandidateFiles,replacementIndependent,
  replacementFail as fail, replacementSame as same, replacementProof as proof } from './deploymentReplacementData.js';

const stamp = () => new Date().toISOString();
type Origin = Awaited<ReturnType<typeof readReplacementOrigin>>;
/** Current stopped-project/content observation. The only original-container data access is a fixed read-only archive request. */
async function currentCheck(root: string, phase: 'initial' | 'final', replacementId: string, origin: Origin, source: string, signal: AbortSignal) {
  const directory = path.join(root, 'checks', phase); await mkdir(directory, { mode: 0o700 });
  const observations: DeploymentReplacementCheck['observations'] = [];
  const observe = async (name: 'before' | 'after') => {
    const at = path.join(directory, name), observed = await observeDeploymentLifecycle({ directory: path.join(source, 'source'),
      attemptSha256: origin.attempt.source.attemptSha256, output: at, signal });
    const dataDirectory = await observeDeploymentApiDataSetting(origin.origin.dockerContext, origin.origin.apiContainerId, signal);
    const setting = await writePreservationFile(path.join(at, 'api-setting.json'), encode({ schemaVersion: 'sodpub-container-api-setting-1',
      containerId: origin.origin.apiContainerId, dataDirectory, source: 'explicit-single-container-environment', at: stamp() }), 65536);
    const observation = (await readPreservationFile(path.join(at, 'observation.json'), 4 * 1024 * 1024, signal)).proof;
    if (observation.sha256 !== observed.sha256) fail();
    const view = await readContainerDataPhase(at, origin.attempt, observation, setting, signal);
    if (!same(view, origin.baseline)) fail();
    observations.push({ phase: name, proof: observation, setting });
  };
  await observe('before');
  const pass = await streamContainerApiData(origin.origin.dockerContext, origin.origin.apiContainerId, signal,undefined,origin.capacity);
  if (!isContainerDataPass(pass)||containerDataCapacity(pass)!==origin.capacity||pass.revision !== origin.origin.dataRevision || !same(pass.inventory, origin.pass.inventory)) fail();
  const passProof = await writePreservationFile(path.join(directory, 'pass.json'), encode(pass), deploymentReplacementLimits(origin.capacity).dataBytes);
  await observe('after');
  const initialCheck: DeploymentReplacementCheckLegacy = { schemaVersion: 'sodpub-deployment-replacement-check-1', replacementId, phase, at: stamp(),
    observations, pass: passProof, sourceMatched: true, contentMatched: true };
  const check:DeploymentReplacementCheck=origin.capacity==='research'?{...initialCheck,schemaVersion:'sodpub-deployment-replacement-check-2',capacity:'research'}:initialCheck;
  if (!isDeploymentReplacementCheck(check)) fail();
  return writePreservationFile(path.join(directory, 'check.json'), encode(check), limits.metadataBytes);
}
async function outputParent(output: string) {
  let current = await runtimeDirectory(path.dirname(path.resolve(output)));
  for (;;) {
    for (const marker of ['replacement-attempt.json', 'attempt.json', 'runtime.json', 'installation.json', 'preservation.json']) {
      try { await lstat(path.join(current, marker)); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
      fail();
    }
    const parent = path.dirname(current); if (parent === current) return; current = parent;
  }
}
/** Explicit new-project replacement admission. Does not stop/start/delete/recreate the predecessor or switch routing. */
export async function startDeploymentReplacement(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal; beforeWrite?: (signal: AbortSignal) => Promise<void> }) {
  if (!preservationHash(options.requestSha256)) fail();
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile), requestBase = await runtimeDirectory(path.dirname(requestFile));
  const raw = await runtimeJson(requestFile, signal, limits.requestBytes), request = raw.value;
  if (raw.sha256 !== options.requestSha256 || !isDeploymentReplacementRequest(request)) fail();
  const capture = await runtimeDirectory(path.resolve(requestBase, request.capture.directory)), startupRequest = path.resolve(requestBase, request.candidate.startupRequestFile);
  const startRaw = await runtimeJson(startupRequest, signal, 65536), start = startRaw.value;
  if (startRaw.sha256 !== request.candidate.startupRequestSha256 || !isDeploymentStartupRequest(start) || start.actor !== request.actor || start.rationale !== request.rationale) fail();
  const runtime = await runtimeDirectory(path.resolve(path.dirname(startupRequest), start.runtime.directory)), runtimeRequest = path.resolve(path.dirname(startupRequest), start.runtimeRequest.file);
  const runtimeRequestRaw = await runtimeJson(runtimeRequest, signal, 256 * 1024), runtimeRequestValue = runtimeRequestRaw.value;
  if (runtimeRequestRaw.sha256 !== start.runtimeRequest.sha256 || !isInstallationRuntimeRequest(runtimeRequestValue)) fail();
  const installation = await runtimeDirectory(path.resolve(path.dirname(runtimeRequest), runtimeRequestValue.installation.directory));
  const paths: DeploymentReplacementPaths = { capture, startupRequest, runtime, runtimeRequest, installation };
  const original = await readReplacementOrigin(capture, request.capture, signal);
  replacementIndependent([capture, original.attempt.source.directory], [runtime, installation]);
  const parent = await runtimeJson(path.join(capture, 'source/parent/attempt.json'), signal, 4 * 1024 * 1024);
  // The complete capture inspection above checks the lifecycle's original parent proof.
  if (!isDeploymentStartupPlan(parent.value)) fail();
  for (const target of [runtime, installation, options.output]) await assertStartupOutputDisjoint(path.join(capture, 'source/parent'), parent.value, target, signal);
  const selected = await readReplacementCandidate(paths, original.origin, original.pass.inventory, signal,original.capacity),capacity=selected.capacity;
  const originalDataMount = original.baseline.api.mounts.find(m => m.destination === '/app/data')!;
  // Reject an explicitly reused API-data volume. Filesystem aliases across Docker Desktop/remote hosts are an operator boundary.
  if (originalDataMount.type === 'volume' && selected.runtime.externalMounts.some(m => m.kind === 'external-volume' && m.source === originalDataMount.name)) fail();
  for (const mount of selected.runtime.externalMounts.filter(m => m.kind !== 'external-volume'))
    await assertStartupOutputDisjoint(path.join(capture, 'source/parent'), parent.value, mount.source, signal);
  await outputParent(options.output);
  const directory = await reservePreservationOutput(options.output, [requestFile, ...Object.values(paths), ...selected.runtime.externalMounts.filter(m => m.kind !== 'external-volume').map(m => m.source)]);
  const software = await captureSemanticReplaySoftware(signal), softwareBytes = encode(software);
  const softwareProof = await writePreservationFile(path.join(directory, 'controller-software.json'), softwareBytes, SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
  const attempt: DeploymentReplacementAttempt = { schemaVersion: 'sodpub-deployment-replacement-attempt-1', replacementId: request.replacementId, at: stamp(), version: SODPUB_VERSION,
    actor: request.actor, rationale: request.rationale, request: proof(raw), requestBase, paths,
    software: { file: 'controller-software.json', proof: softwareProof, identitySha256: software.identitySha256 }, scope };
  if (!isDeploymentReplacementAttempt(attempt)) fail();
  await writePreservationFile(path.join(directory, 'replacement-request.json'), raw.data!, limits.requestBytes);
  const attemptProof = await writePreservationFile(path.join(directory, 'replacement-attempt.json'), encode(attempt), limits.metadataBytes);
  const result: DeploymentReplacementResult = { schemaVersion: 'sodpub-deployment-replacement-result-1', replacementId: request.replacementId, at: stamp(), attempt: attemptProof,
    admission: null, boundary: null, child: null, state: 'incomplete', effect: 'not-requested', error: null, scope };
  try {
    await copyReplacementOrigin(capture, path.join(directory, 'origin'), original, signal);
    await mkdir(path.join(directory, 'candidate'), { mode: 0o700 }); await mkdir(path.join(directory, 'checks'), { mode: 0o700 });
    const retained: Partial<DeploymentReplacementAdmission['proofs']> = {};
    for (const [key, [file, maximum]] of Object.entries(replacementCandidateFiles(capacity))) {
      const record = selected.records[key as keyof typeof REPLACEMENT_CANDIDATE_FILES];
      retained[key as keyof typeof REPLACEMENT_CANDIDATE_FILES] = await writePreservationFile(path.join(directory, 'candidate', file), record.data!, maximum);
    }
    const initialCheck = await currentCheck(directory, 'initial', request.replacementId, original, path.join(directory, 'origin'), signal);
    const initialAdmission: DeploymentReplacementAdmissionLegacy = { schemaVersion: 'sodpub-deployment-replacement-admission-1', replacementId: request.replacementId, at: stamp(), attempt: attemptProof,
      origin: original.origin, candidate: selected.candidate, proofs: { ...retained as Pick<DeploymentReplacementAdmission['proofs'], keyof typeof REPLACEMENT_CANDIDATE_FILES>,
        captureAttempt: proof(original.attemptRaw), captureResult: proof(original.resultRaw), snapshot: proof(original.manifestRaw), initialCheck }, scope };
    const admission:DeploymentReplacementAdmission=capacity==='research'?{...initialAdmission,schemaVersion:'sodpub-deployment-replacement-admission-2',capacity:'research'}:initialAdmission;
    if (!isDeploymentReplacementAdmission(admission)) fail();
    result.admission = await writePreservationFile(path.join(directory, 'replacement-admission.json'), encode(admission), limits.metadataBytes);
    const admissionProof = result.admission;
    const child = await startDeployment({ requestFile: startupRequest, requestSha256: startRaw.sha256, output: path.join(directory, 'run'), confirmedStopped: true, localBindHost: true,
      exclusiveProjectWriter: true, signal,
      onAttempt: async value => {
        result.child = { directory: 'run', operationId: value.operationId, attemptSha256: value.attemptSha256, resultSha256: null };
        await writePreservationFile(path.join(directory, 'child.json'), encode(result.child), limits.metadataBytes);
      },
      beforeWrite: async value => {
        if (!result.child || result.child.operationId !== value.plan.operationId || result.child.attemptSha256 !== value.attemptSha256
          || value.plan.projectName !== selected.candidate.projectName || value.plan.runtime.manifestSha256 !== selected.records.runtime.sha256
          || value.plan.runtime.requestSha256 !== selected.records.runtimeRequest.sha256 || value.plan.runtime.installationId !== selected.candidate.installationId
          || value.plan.dockerContext !== original.origin.dockerContext || value.plan.expectedEngineId !== original.origin.expectedEngineId) fail();
        const currentOrigin = await readReplacementOrigin(capture, request.capture, value.signal);
        const retainedOrigin = await readReplacementOrigin(path.join(directory, 'origin'), request.capture, value.signal);
        if (!same(currentOrigin.origin, original.origin) || !same(retainedOrigin.origin, original.origin) || !same(currentOrigin.baseline, retainedOrigin.baseline)) fail();
        const present = await readReplacementCandidate(paths, original.origin, original.pass.inventory, value.signal,original.capacity);
        if (present.capacity!==capacity||!same(present.candidate, selected.candidate) || Object.keys(REPLACEMENT_CANDIDATE_FILES).some(k =>
          !same(proof(present.records[k as keyof typeof REPLACEMENT_CANDIDATE_FILES]), proof(selected.records[k as keyof typeof REPLACEMENT_CANDIDATE_FILES])))) fail();
        await runtimeNoClaims(selected.candidate.dataDirectory);
        if (!same(proof(await runtimeJson(requestFile, value.signal, limits.requestBytes)), proof(raw))
          || !same((await readPreservationFile(path.join(directory, 'replacement-admission.json'), limits.metadataBytes, value.signal)).proof, admissionProof)
          || (await captureSemanticReplaySoftware(value.signal)).identitySha256 !== software.identitySha256) fail();
        const finalCheck = await currentCheck(directory, 'final', request.replacementId, original, path.join(directory, 'origin'), value.signal);
        if (!same(proof(await runtimeJson(requestFile, value.signal, limits.requestBytes)), proof(raw))
          || (await captureSemanticReplaySoftware(value.signal)).identitySha256 !== software.identitySha256) fail();
        await options.beforeWrite?.(value.signal);
        const boundary: DeploymentReplacementBoundary = { schemaVersion: 'sodpub-deployment-replacement-boundary-1', replacementId: request.replacementId, at: stamp(),
          attempt: attemptProof, admission: admissionProof, finalCheck, child: { directory: 'run', operationId: value.plan.operationId, attemptSha256: value.attemptSha256 }, effects: 'possible' };
        if (!isDeploymentReplacementBoundary(boundary)) fail();
        result.boundary = await writePreservationFile(path.join(directory, 'replacement-boundary.json'), encode(boundary), limits.metadataBytes); result.effect = 'possible';
      } });
    if (!result.child || child.plan.operationId !== result.child.operationId || child.attemptSha256 !== result.child.attemptSha256) fail();
    result.child.resultSha256 = child.resultSha256;
    if (child.result.cliCompleted) result.effect = 'command-completed';
    if (result.boundary && child.result.state === 'started-observed') result.state = 'candidate-started-observed';
    if (result.state !== 'candidate-started-observed') result.error = signal.aborted ? 'interrupted' : 'unconfirmed';
  } catch { result.error = signal.aborted ? 'interrupted' : 'unconfirmed'; }
  result.at = stamp(); if (!isDeploymentReplacementResult(result)) fail();
  const saved = await writePreservationFile(path.join(directory, 'replacement-result.json'), encode(result), limits.metadataBytes);
  await writePreservationFile(path.join(directory, 'replacement-result.sha256'), Buffer.from(saved.sha256 + '  replacement-result.json\n'), 128);
  return { ...(capacity==='research'?{capacity}:{}),directory, attemptSha256: attemptProof.sha256, resultSha256: saved.sha256, result };
}
