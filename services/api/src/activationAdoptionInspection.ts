import path from 'node:path';
import { lstat } from 'node:fs/promises';
import { ACTIVATION_ADOPTION_STAGES as stages, SEMANTIC_REPLAY_LIMITS, isActivationAdoptionRequest, isActivationAdoptionAttempt, isActivationAdoptionResult,
  isSemanticSoftware, semanticSoftwareContent, isGatewayChange, isGatewayStatus, isGatewayHead, isBuildSummary, canonicalBuildIdentity, preservationHash,
  type PreservationProof, type GatewayChange } from '@sodpub/core';
import { readActivationHistory, matchActivationHistory, inspectAdoptionCurrent, checkAdoptionGatewaySelection } from './activationAdoptionEvidence.js';
import { runtimeJson, runtimeDirectory, runtimeTopEntries, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { readPreservationFile } from './installationPreservationFiles.js';
import { containerDataHistoryInventory } from './containerDataHistory.js';
import { readGatewayState } from './frontendGatewayState.js';
import { cutoverSame as same, cutoverFail as fail, cutoverProof as proof, cutoverObject as object } from './deploymentCutoverFiles.js';

/** Selected local evidence only. Never calls the gateway, daemon, candidate data, ownership or original embedded paths. */
export async function inspectActivationAdoption(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  if (!preservationHash(options.attemptSha256) || options.resultSha256 !== undefined && !preservationHash(options.resultSha256)) fail();
  const directory = await runtimeDirectory(options.directory), signal = options.signal;
  const dirs = ['steps', 'predecessor', 'candidate-current', 'candidate-before-routing', 'gateway-initial-history', 'gateway-active-history'];
  const files = ['adoption-request.json', 'adoption-attempt.json', 'adoption-result.json', 'adoption-result.sha256', 'controller-software.json', 'gateway-config.json', 'gateway-change.json',
    'gateway-initial.json', 'gateway-initial-history.json', 'gateway-before-routing.json', 'gateway-admission.json', 'gateway-active.json', 'gateway-active-history.json', 'frontend-body.json', 'frontend-before-routing.json'];
  for (const e of await runtimeTopEntries(directory, dirs.length + files.length)) if (e.isSymbolicLink() || (dirs.includes(e.name) ? !e.isDirectory() : !files.includes(e.name) || !e.isFile())) fail();
  const read = (name: string, maximum = 256 * 1024) => runtimeJson(path.join(directory, ...name.split('/')), signal, maximum);
  const a = await read('adoption-attempt.json'), attempt = a.value, r = await read('adoption-request.json', 65536), request = r.value;
  if (a.sha256 !== options.attemptSha256 || !isActivationAdoptionAttempt(attempt) || !isActivationAdoptionRequest(request) || !same(proof(r), attempt.request) || attempt.adoptionId !== request.adoptionId
    || path.resolve(attempt.requestBase, request.predecessor.directory) !== attempt.paths.predecessor || path.resolve(attempt.requestBase, request.gateway.directory) !== attempt.paths.gateway) fail();
  const softwareRaw = await read('controller-software.json', SEMANTIC_REPLAY_LIMITS.softwareJsonBytes), software = softwareRaw.value;
  if (!same(proof(softwareRaw), attempt.software.proof) || !isSemanticSoftware(software) || software.identitySha256 !== attempt.software.identitySha256 || hash(semanticSoftwareContent(software)) !== software.identitySha256) fail();
  const config = await read('gateway-config.json', 65536); if (config.sha256 !== request.gateway.configSha256) fail();
  const base = { schemaVersion: 'sodpub-activation-adoption-inspection-1', directory, adoptionId: request.adoptionId, mode: request.mode, attemptSha256: a.sha256,
    scope: { originalPaths: 'not-opened', currentData: 'not-opened', daemonAndGateway: 'not-observed', originalStartupCompletion: 'not-inferred', actions: 'none', signature: 'none', unreferencedPartialFiles: 'not-verified' } };
  try { await lstat(path.join(directory, 'adoption-result.json')); } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined) return { ...base, state: 'no-final-result', verified: 'request-attempt-software-only' }; throw e;
  }
  const rr = await read('adoption-result.json'), result = rr.value;
  if (!isActivationAdoptionResult(result) || result.adoptionId !== request.adoptionId || !same(result.attempt, proof(a)) || options.resultSha256 !== undefined && rr.sha256 !== options.resultSha256
    || request.mode === 'observe' && result.effects !== 'not-requested' || result.state !== 'incomplete' && result.state !== (request.mode === 'observe' ? 'selected-active-observed' : 'activated-observed')) fail();
  const checksum = await readPreservationFile(path.join(directory, 'adoption-result.sha256'), 128, signal, true); if (checksum.bytes.toString('utf8') !== rr.sha256 + '  adoption-result.json\n') fail();
  const details = new Map<string, Record<string, unknown>>(); let previous: PreservationProof | null = null;
  for (const [i, step] of result.steps.entries()) {
    const raw = await read('steps/' + stages[i] + '.json'), v = raw.value;
    if (!same(proof(raw), step.proof) || !object(v) || Object.keys(v).length !== 6 || v.schemaVersion !== 'sodpub-activation-adoption-stage-1' || v.adoptionId !== request.adoptionId
      || v.stage !== step.stage || typeof v.at !== 'string' || !Number.isFinite(Date.parse(v.at)) || !same(v.previous, previous) || !object(v.details)) fail();
    previous = step.proof; details.set(step.stage, v.details);
  }
  if (!details.has('history-bound')) return { ...base, resultSha256: rr.sha256, state: result.state, effects: result.effects, verified: 'request-attempt-software-result-prefix-only' };
  const history = await readActivationHistory({ directory: path.join(directory, 'predecessor'), attemptSha256: request.predecessor.attemptSha256, signal }); matchActivationHistory(history, request);
  if (history.prefix.attempt.paths.gateway !== attempt.paths.gateway || !same(config.value, history.prefix.config) || !same(details.get('history-bound'), { prefixSha256: request.predecessor.prefixSha256, admission: request.admission })) fail();
  const status = async (name: string, expected: unknown, head: unknown, mode: 'maintenance' | 'serving') => {
    const raw = await read(name, 65536), v = raw.value;
    if (!same(proof(raw), expected) || !isGatewayStatus(v) || v.gatewayId !== history.prefix.config.gatewayId || v.configSha256 !== request.gateway.configSha256 || !same(v.head, head)
      || v.configuration !== 'ok' || v.stopping || v.selection.mode !== mode || (mode === 'maintenance' ? !v.drained : v.selection.targetId !== history.target.id || !v.acceptingNew)) fail(); return v;
  };
  const gatewayHistory = async (name: string, expected: unknown, head: unknown) => {
    const raw = await read(name + '.json', 8 * 1024 * 1024), tree = await containerDataHistoryInventory(path.join(directory, name), signal);
    if (!same(proof(raw), expected) || !same(raw.value, tree)) fail();
    const gateway = await readGatewayState(path.join(directory, name), request.gateway.configSha256, signal); if (!same(gateway.head, head)) fail(); return gateway;
  };
  const selectedStage = details.get('gateway-selected'); let initial: Awaited<ReturnType<typeof readGatewayState>> | undefined;
  const initialMode = request.mode === 'observe' ? 'serving' : 'maintenance';
  if (selectedStage) {
    if (selectedStage.mode !== request.mode || !same(selectedStage.head, request.gateway.expectedHead)) fail();
    await status('gateway-initial.json', selectedStage.observation, selectedStage.head, initialMode); initial = await gatewayHistory('gateway-initial-history', selectedStage.history, selectedStage.head);
    checkAdoptionGatewaySelection(initial, history, request);
  }
  const checkCurrent = async (name: string, expected: unknown, settingProof: unknown) => {
    if (!object(expected) || !Number.isSafeInteger(expected.bytes) || typeof expected.sha256 !== 'string') fail();
    const selected = await inspectAdoptionCurrent(path.join(directory, name), history, request, expected as PreservationProof, signal);
    const raw = await read(name + '/api-data-setting.json'), v = raw.value;
    if (!same(proof(raw), settingProof) || !object(v) || Object.keys(v).length !== 6 || v.schemaVersion !== 'sodpub-adoption-api-data-setting-1'
      || v.containerId !== selected.apiBefore.id || v.settingBefore !== '/app/data' || v.settingAfter !== '/app/data' || !same(v.before, selected.apiBefore) || !same(v.after, selected.apiAfter) || !same(v.before, v.after)) fail();
    return selected;
  };
  const currentStage = details.get('candidate-current'), current = currentStage ? await checkCurrent('candidate-current', currentStage.observation, currentStage.setting) : null;
  const checkFrontend = async (file: string, d: Record<string, unknown>, selected: NonNullable<typeof current>) => {
    const raw = await read(file, 65536), v = raw.value;
    if (!same(proof(raw), d.body) || !isBuildSummary(v) || hash(canonicalBuildIdentity(v)) !== v.identitySha256 || !same(v, selected.frontend) || !same(v, d.summary)
      || d.url !== new URL('/sodpub-build.json', history.target.origin).href || typeof d.observedAt !== 'string' || !Number.isFinite(Date.parse(d.observedAt))) fail();
  };
  const frontend = details.get('frontend-build'); if (frontend) { if (!current) fail(); await checkFrontend('frontend-body.json', frontend, current); }
  const routing = details.get('routing-intent'); let change: GatewayChange | null = null, changeProof: PreservationProof | null = null;
  if (routing) {
    if (routing.mode !== request.mode || routing.targetId !== history.target.id) fail();
    if (request.mode === 'observe') { if (routing.request !== null) fail(); }
    else {
      const raw = await read('gateway-change.json', 16384), v = raw.value;
      if (!same(proof(raw), routing.request) || !isGatewayChange(v) || v.gatewayId !== history.prefix.config.gatewayId || v.configSha256 !== request.gateway.configSha256 || v.action !== 'activate' || v.targetId !== history.target.id || !same(v.expectedHead, request.gateway.expectedHead)) fail();
      if (request.mode === 'finish-original') {
        const old = await readPreservationFile(path.join(directory, 'predecessor/gateway-change.json'), 16384, signal, true);
        const intent = await read('predecessor/steps/activation-intent.json');
        if (!history.prefix.manifest.completeStages.includes('activation-intent') || !same(proof(raw), old.proof) || v.changeId !== history.prefix.request.cutoverId || v.actor !== history.prefix.request.actor || v.rationale !== history.prefix.request.rationale || v.requestedAt !== history.prefix.request.requestedAt
          || !object(intent.value) || !same(intent.value.details, { request: old.proof, targetId: history.target.id })) fail();
      } else if (v.changeId !== request.adoptionId || v.actor !== request.actor || v.rationale !== request.rationale || v.requestedAt !== request.requestedAt) fail();
      change = v; changeProof = proof(raw);
    }
  }
  const routed = details.get('routing-selected');
  if (routed) {
    if (!isGatewayHead(routed.head) || !object(routed.frontend)) fail();
    const fresh = await checkCurrent('candidate-before-routing', routed.candidateObservation, routed.setting); await checkFrontend('frontend-before-routing.json', routed.frontend, fresh);
    const before = await read('gateway-before-routing.json', 65536); await status('gateway-before-routing.json', proof(before), request.gateway.expectedHead, initialMode);
    if (request.mode === 'observe' && !same(routed.head, request.gateway.expectedHead) || request.mode !== 'observe' && routed.head.sequence !== request.gateway.expectedHead.sequence + 1) fail();
  }
  const active = details.get('gateway-active');
  if (active) {
    if (!routed || !same(active.head, routed.head)) fail();
    await status('gateway-active.json', active.observation, active.head, 'serving'); const gateway = await gatewayHistory('gateway-active-history', active.history, active.head);
    if (gateway.pending.length || gateway.record.selection.mode !== 'serving' || gateway.record.selection.targetId !== history.target.id) fail();
    if (change) {
      const record = gateway.record;
      if (!same(record.request, changeProof) || record.changeId !== change.changeId || record.actor !== change.actor || record.rationale !== change.rationale || record.requestedAt !== change.requestedAt || !same(record.previous, change.expectedHead)) fail();
    }
    if (initial && !same(gateway.records.slice(0, initial.records.length), initial.records)) fail();
  }
  if (request.mode !== 'observe' && details.has('routing-intent') && result.effects !== 'possible') fail();
  return { ...base, resultSha256: rr.sha256, resultPin: options.resultSha256 ? 'matched' : 'not-provided', state: result.state, effects: result.effects,
    completeStages: result.steps.map(s => s.stage), verified: 'selected-historical-admission-payloads-and-recorded-current-routing-evidence', currentReadiness: 'not-observed' };
}
