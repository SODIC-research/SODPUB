import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { SODPUB_VERSION, CUTOVER_LIMITS as limits, SEMANTIC_REPLAY_LIMITS, ACTIVATION_ADOPTION_STAGES as stages, ACTIVATION_ADOPTION_SCOPE as scope,
  isActivationAdoptionRequest, isActivationAdoptionAttempt, isActivationAdoptionResult, isGatewayChange, preservationHash,
  type ActivationAdoptionRequest, type ActivationAdoptionAttempt, type ActivationAdoptionResult, type GatewayChange, type GatewayHead } from '@sodpub/core';
import { observeDeploymentContainer, observeDeploymentApiDataSetting } from '../../../packages/core/dist/deploymentDocker.js';
import { runtimeJson, runtimeDirectory, runtimeEncode as encode } from './nodeRuntimeFiles.js';
import { reservePreservationOutput, writePreservationFile } from './installationPreservationFiles.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { assertStartupOutputDisjoint, collectStartupProjectObservation } from './deploymentStartup.js';
import { readGatewayState, appendGatewayChange } from './frontendGatewayState.js';
import { observeGateway } from './frontendGateway.js';
import { frontendBuild } from './deploymentCutover.js';
import { containerDataHistoryInventory, copyContainerDataHistory } from './containerDataHistory.js';
import { readActivationHistory, matchActivationHistory, retainActivationHistory, inspectAdoptionCurrent, checkAdoptionMount, checkAdoptionGatewaySelection } from './activationAdoptionEvidence.js';
import { cutoverSame as same, cutoverFail as fail, cutoverProof as proof, cutoverStamp as stamp } from './deploymentCutoverFiles.js';

/** Explicit operator operation. Only gateway history is changed; no restore/up/start/stop/build/pull is invoked. */
export async function adoptDeploymentActivation(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal }) {
  if (!preservationHash(options.requestSha256)) fail();
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile), requestBase = await runtimeDirectory(path.dirname(requestFile));
  const raw = await runtimeJson(requestFile, signal, limits.requestBytes), request = raw.value;
  if (raw.sha256 !== options.requestSha256 || !isActivationAdoptionRequest(request)) fail();
  const paths = { predecessor: await runtimeDirectory(path.resolve(requestBase, request.predecessor.directory)), gateway: await runtimeDirectory(path.resolve(requestBase, request.gateway.directory)) };
  const source = await readActivationHistory({ directory: paths.predecessor, attemptSha256: request.predecessor.attemptSha256, resultSha256: request.predecessor.resultSha256 ?? undefined, signal });
  matchActivationHistory(source, request); if (source.prefix.attempt.paths.gateway !== paths.gateway) fail();
  const gateway = await readGatewayState(paths.gateway, request.gateway.configSha256, signal);
  checkAdoptionGatewaySelection(gateway, source, request);
  let changeBytes: Buffer | null = null;
  if (request.mode === 'finish-original') {
    if (!source.prefix.manifest.completeStages.includes('activation-intent')) fail();
    const old = await runtimeJson(path.join(paths.predecessor, 'gateway-change.json'), signal, 16384), v = old.value;
    const intent = await runtimeJson(path.join(paths.predecessor, 'steps/activation-intent.json'), signal, limits.metadataBytes);
    if (!isGatewayChange(v) || v.gatewayId !== gateway.config.gatewayId || v.changeId !== source.prefix.request.cutoverId || v.action !== 'activate' || v.targetId !== source.target.id || v.configSha256 !== request.gateway.configSha256
      || !same(v.expectedHead, request.gateway.expectedHead) || v.actor !== source.prefix.request.actor || v.rationale !== source.prefix.request.rationale || v.requestedAt !== source.prefix.request.requestedAt
      || !same((intent.value as { details?: unknown }).details, { request: proof(old), targetId: source.target.id })) fail();
    changeBytes = old.data!;
  } else if (request.mode === 'activate') {
    const change: GatewayChange = { schemaVersion: 'sodpub-frontend-gateway-change-1', gatewayId: gateway.config.gatewayId, configSha256: request.gateway.configSha256,
      changeId: request.adoptionId, expectedHead: request.gateway.expectedHead, requestedAt: request.requestedAt, actor: request.actor, rationale: request.rationale,
      action: 'activate', targetId: source.target.id, acknowledgements: { exclusiveRoutingControl: true, externalDependenciesReviewed: true } };
    if (!isGatewayChange(change)) fail(); changeBytes = encode(change);
  }
  await assertStartupOutputDisjoint(path.join(source.replacement.directory, 'run'), source.replacement.startup.plan, options.output, signal);
  // Keep new control journals outside every retained installation/history, including their unreferenced children.
  for (let ancestor = await runtimeDirectory(path.dirname(path.resolve(options.output)));; ancestor = path.dirname(ancestor)) {
    for (const marker of ['adoption-attempt.json', 'cutover-attempt.json', 'replacement-attempt.json', 'attempt.json', 'installation.json', 'runtime.json']) {
      try { await lstat(path.join(ancestor, marker)); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') continue; throw e; } fail();
    }
    if (path.dirname(ancestor) === ancestor) break;
  }
  const directory = await reservePreservationOutput(options.output, [requestFile, ...Object.values(paths)]); await mkdir(path.join(directory, 'steps'), { mode: 0o700 });
  await writePreservationFile(path.join(directory, 'adoption-request.json'), raw.data!, limits.requestBytes);
  await writePreservationFile(path.join(directory, 'gateway-config.json'), gateway.raw.data!, 65536);
  const software = await captureSemanticReplaySoftware(signal), softwareProof = await writePreservationFile(path.join(directory, 'controller-software.json'), encode(software), SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
  const attempt: ActivationAdoptionAttempt = { schemaVersion: 'sodpub-activation-adoption-attempt-1', adoptionId: request.adoptionId, at: stamp(), version: SODPUB_VERSION,
    request: proof(raw), requestBase, paths, software: { proof: softwareProof, identitySha256: software.identitySha256 }, scope };
  if (!isActivationAdoptionAttempt(attempt)) fail();
  const attemptProof = await writePreservationFile(path.join(directory, 'adoption-attempt.json'), encode(attempt), limits.metadataBytes);
  const result: ActivationAdoptionResult = { schemaVersion: 'sodpub-activation-adoption-result-1', adoptionId: request.adoptionId, at: stamp(), attempt: attemptProof, steps: [], state: 'incomplete', effects: 'not-requested', error: null, scope };
  const step = async (stage: typeof stages[number], details: unknown) => {
    if (stages[result.steps.length] !== stage) fail();
    const stored = await writePreservationFile(path.join(directory, 'steps', stage + '.json'), encode({ schemaVersion: 'sodpub-activation-adoption-stage-1', adoptionId: request.adoptionId,
      stage, at: stamp(), previous: result.steps.at(-1)?.proof ?? null, details }), limits.metadataBytes);
    result.steps.push({ stage, proof: stored }); if (stage === 'routing-intent' && request.mode !== 'observe') result.effects = 'possible';
  };
  const checkpoint = async () => {
    signal.throwIfAborted(); if (!same(proof(await runtimeJson(requestFile, signal, limits.requestBytes)), proof(raw)) || (await captureSemanticReplaySoftware(signal)).identitySha256 !== software.identitySha256) fail();
    const selected = await readActivationHistory({ directory: paths.predecessor, attemptSha256: request.predecessor.attemptSha256, signal }); matchActivationHistory(selected, request);
    const retained = await readActivationHistory({ directory: path.join(directory, 'predecessor'), attemptSha256: request.predecessor.attemptSha256, signal }); matchActivationHistory(retained, request);
  };
  const held = async (head: GatewayHead, mode: 'maintenance' | 'serving', file: string, wait = false) => {
    const observationSignal = wait ? AbortSignal.any([signal, AbortSignal.timeout(request.waitSeconds * 1000)]) : signal;
    for (;;) {
      const current = await readGatewayState(paths.gateway, request.gateway.configSha256, observationSignal);
      if (!same(current.head, head) || current.record.selection.mode !== mode || mode === 'serving' && current.record.selection.targetId !== source.target.id) fail();
      if (same(head, request.gateway.expectedHead)) checkAdoptionGatewaySelection(current, source, request);
      else if (current.pending.length) fail();
      const status = await observeGateway(gateway.config, request.gateway.configSha256, observationSignal);
      if (status.head.sequence > head.sequence || status.head.sequence === head.sequence && !same(status.head, head)) fail();
      if (same(status.head, head) && status.configuration === 'ok' && !status.stopping && status.selection.mode === mode && (mode === 'maintenance' ? status.drained : status.selection.targetId === source.target.id && status.acceptingNew)) {
        const stored = await writePreservationFile(path.join(directory, file), encode(status), 65536); return { status, proof: stored };
      }
      if (!wait) fail(); await delay(1000, undefined, { signal: observationSignal });
    }
  };
  const retainGateway = async (name: string) => {
    const inventory = await containerDataHistoryInventory(paths.gateway, signal); await copyContainerDataHistory(paths.gateway, path.join(directory, name), inventory, signal);
    const stored = await writePreservationFile(path.join(directory, name + '.json'), encode(inventory), 8 * 1024 * 1024); return stored;
  };
  const currentCandidate = async (name: string) => {
    const plan = source.replacement.startup.plan, apiService = plan.services.find(s => s.role === 'api'), id = request.candidate.bindings.find(b => b.service === apiService?.name)?.containerId;
    if (!id) fail();
    const before = await observeDeploymentContainer(plan.dockerContext, id, signal); checkAdoptionMount(before, request);
    const settingBefore = await observeDeploymentApiDataSetting(plan.dockerContext, id, signal);
    const collected = await collectStartupProjectObservation({ plan, attemptSha256: request.admission.startupAttemptSha256, recipeDirectory: path.join(source.replacement.directory, 'run'), output: path.join(directory, name), signal });
    const selected = await inspectAdoptionCurrent(collected.directory, source, request, collected.proof, signal);
    const settingAfter = await observeDeploymentApiDataSetting(plan.dockerContext, id, signal), after = await observeDeploymentContainer(plan.dockerContext, id, signal); checkAdoptionMount(after, request);
    if (!same(before, selected.apiBefore) || !same(after, selected.apiAfter) || !same(before, after)) fail();
    const setting = await writePreservationFile(path.join(directory, name, 'api-data-setting.json'), encode({ schemaVersion: 'sodpub-adoption-api-data-setting-1', containerId: id, settingBefore, settingAfter, before, after }), limits.metadataBytes);
    return { collected, selected, setting };
  };
  try {
    await retainActivationHistory(source, path.join(directory, 'predecessor'), signal);
    const copy = await readActivationHistory({ directory: path.join(directory, 'predecessor'), attemptSha256: request.predecessor.attemptSha256, signal }); matchActivationHistory(copy, request);
    await checkpoint(); await step('history-bound', { prefixSha256: request.predecessor.prefixSha256, admission: request.admission });
    const initialMode = request.mode === 'observe' ? 'serving' : 'maintenance';
    const initial = await held(request.gateway.expectedHead, initialMode, 'gateway-initial.json'), initialHistory = await retainGateway('gateway-initial-history');
    await step('gateway-selected', { mode: request.mode, head: request.gateway.expectedHead, observation: initial.proof, history: initialHistory });
    const current = await currentCandidate('candidate-current'); await step('candidate-current', { observation: current.collected.proof, setting: current.setting });
    const publicBuild = await frontendBuild(source.target.origin, current.selected.frontend, signal), body = await writePreservationFile(path.join(directory, 'frontend-body.json'), publicBuild.bytes, 65536);
    await step('frontend-build', { body, summary: publicBuild.summary, url: publicBuild.url, observedAt: publicBuild.observedAt });
    await checkpoint();
    const changeFile = path.join(directory, 'gateway-change.json'), changeProof = changeBytes ? await writePreservationFile(changeFile, changeBytes, 16384) : null;
    await step('routing-intent', { mode: request.mode, request: changeProof, targetId: source.target.id });
    let activeHead = request.gateway.expectedHead;
    const fresh = await currentCandidate('candidate-before-routing');
    const buildAgain = await frontendBuild(source.target.origin, fresh.selected.frontend, signal), freshBody = await writePreservationFile(path.join(directory, 'frontend-before-routing.json'), buildAgain.bytes, 65536);
    await checkpoint(); await held(request.gateway.expectedHead, initialMode, 'gateway-before-routing.json');
    if (request.mode !== 'observe') {
      if (!changeProof) fail();
      const applied = await appendGatewayChange({ directory: paths.gateway, configSha256: request.gateway.configSha256, requestFile: changeFile, requestSha256: changeProof.sha256, signal,
        beforeActivation: async () => (await held(request.gateway.expectedHead, 'maintenance', 'gateway-admission.json')).status });
      if (!same(applied.head, applied.selectedHead)) fail(); activeHead = applied.head;
    }
    await step('routing-selected', { head: activeHead, candidateObservation: fresh.collected.proof, setting: fresh.setting,
      frontend: { body: freshBody, summary: buildAgain.summary, url: buildAgain.url, observedAt: buildAgain.observedAt } });
    const active = await held(activeHead, 'serving', 'gateway-active.json', true), finalHistory = await retainGateway('gateway-active-history');
    await checkpoint(); await step('gateway-active', { head: activeHead, observation: active.proof, history: finalHistory });
    result.state = request.mode === 'observe' ? 'selected-active-observed' : 'activated-observed';
  } catch { result.error = signal.aborted ? 'interrupted' : 'unconfirmed'; }
  result.at = stamp(); if (!isActivationAdoptionResult(result)) fail();
  const stored = await writePreservationFile(path.join(directory, 'adoption-result.json'), encode(result), limits.metadataBytes);
  await writePreservationFile(path.join(directory, 'adoption-result.sha256'), Buffer.from(stored.sha256 + '  adoption-result.json\n'), 128);
  return { directory, attemptSha256: attemptProof.sha256, resultSha256: stored.sha256, result };
}
