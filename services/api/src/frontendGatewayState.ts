import path from 'node:path';
import { isIP } from 'node:net';
import { mkdir } from 'node:fs/promises';
import { FRONTEND_GATEWAY_LIMITS as limits, isGatewayConfig, isGatewayRecord, isGatewayChange, gatewayChangeRecord, writeAtomicJson,
  preservationHash, preservationText, workbenchDraftJson, isGatewayStatus, type GatewayConfig, type GatewayRecord, type GatewayHead, type GatewayStatus } from '@sodpub/core';
import { runtimeJson, runtimeDirectory, runtimeTopEntries, runtimeWrite, runtimeEncode as encode, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { reservePreservationOutput } from './installationPreservationFiles.js';

export class FrontendGatewayError extends Error { constructor() { super('frontend-gateway-unconfirmed-keep-state-and-inspect'); } }
function fail(): never { throw new FrontendGatewayError(); }
export const gatewaySame = (a: unknown, b: unknown) => workbenchDraftJson(a) === workbenchDraftJson(b);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numbered = (n: number) => String(n).padStart(6, '0') + '.json';
const file = (root: string, group: string, n: number) => path.join(root, group, numbered(n));
const proof = (v: { bytes: number; sha256: string }) => ({ bytes: v.bytes, sha256: v.sha256 });
function admission(value: unknown, config: GatewayConfig, configSha256: string, expected: GatewayHead): value is GatewayStatus {
  return isGatewayStatus(value) && value.gatewayId === config.gatewayId && value.configSha256 === configSha256 && gatewaySame(value.head, expected)
    && value.selection.mode === 'maintenance' && value.drained && !value.stopping && value.configuration === 'ok';
}
export async function gatewayConfiguration(directory: string, configSha256: string, signal: AbortSignal) {
  if (!preservationHash(configSha256)) fail();
  const root = await runtimeDirectory(directory), raw = await runtimeJson(path.join(root, 'config.json'), signal, limits.configBytes), config = raw.value;
  if (raw.sha256 !== configSha256 || !isGatewayConfig(config) || !isIP(config.listen.host) && config.listen.host !== 'localhost') fail();
  // Never allow an explicitly identical public/control endpoint as a backend; operator DNS aliases still require review.
  if (config.targets.some(t => t.origin === config.publicOrigin || t.origin === config.controlOrigin)) fail();
  return { root, config, raw };
}
/** Complete bounded committed chain. Unpublished records/atomic temporaries remain visible as pending; no original application data is opened. */
export async function readGatewayState(directory: string, configSha256: string, signal: AbortSignal) {
  const selected = await gatewayConfiguration(directory, configSha256, signal), { root, config } = selected;
  for (const entry of await runtimeTopEntries(root, 5)) if (entry.isSymbolicLink() || (entry.name === 'config.json' ? !entry.isFile()
    : !['records', 'requests', 'commits', 'admissions'].includes(entry.name) || !entry.isDirectory())) fail();
  const committed: number[] = [], pending: string[] = [];
  for (const group of ['records', 'requests', 'commits', 'admissions']) {
    await runtimeDirectory(path.join(root, group));
    for (const entry of await runtimeTopEntries(path.join(root, group), group === 'commits' ? limits.generations * 2 : limits.generations)) {
      if (!entry.isFile() || entry.isSymbolicLink()) fail();
      const normal = /^\d{6}\.json$/.test(entry.name);
      if (normal) { const n = Number(entry.name.slice(0, 6)); if (n >= limits.generations || n === 0 && ['requests', 'admissions'].includes(group)) fail(); if (group === 'commits') committed.push(n); }
      else if (group === 'commits' && /^\d{6}\.json\.[a-f0-9-]{36}\.tmp$/.test(entry.name)) pending.push(group + '/' + entry.name);
      else fail();
    }
  }
  committed.sort((a, b) => a - b);
  if (!committed.length || committed.some((n, i) => n !== i)) fail();
  const records: Array<{ head: GatewayHead; record: GatewayRecord }> = [], changeIds = new Set<string>();
  for (const n of committed) {
    const raw = await runtimeJson(file(root, 'records', n), signal, limits.recordBytes), record = raw.value;
    const marker = (await runtimeJson(file(root, 'commits', n), signal, 1024)).value;
    if (!isGatewayRecord(record) || record.sequence !== n || record.gatewayId !== config.gatewayId || record.configSha256 !== configSha256
      || !object(marker) || Object.keys(marker).length !== 3 || marker.schemaVersion !== 'sodpub-frontend-gateway-commit-1' || marker.sequence !== n || marker.recordSha256 !== raw.sha256
      || n > 0 && !gatewaySame(record.previous, records[n - 1].head) || record.selection.mode === 'serving' && !config.targets.some(t => t.id === record.selection.targetId)) fail();
    if (n > 0) {
      if (!record.changeId || changeIds.has(record.changeId)) fail(); changeIds.add(record.changeId);
      const requestRaw = await runtimeJson(file(root, 'requests', n), signal, limits.requestBytes), request = requestRaw.value;
      if (!isGatewayChange(request) || !gatewaySame(record, gatewayChangeRecord(request, proof(requestRaw), record.admission))) fail();
      if (request.action === 'activate' && records[n - 1].record.selection.mode !== 'maintenance') fail();
      if (record.admission) { const raw = await runtimeJson(file(root, 'admissions', n), signal, limits.statusBytes);
        if (!gatewaySame(proof(raw), record.admission) || !admission(raw.value, config, configSha256, records[n - 1].head)) fail(); }
    }
    records.push({ head: { sequence: n, sha256: raw.sha256 }, record });
  }
  for (const group of ['records', 'requests', 'admissions']) for (const entry of await runtimeTopEntries(path.join(root, group), limits.generations))
    if (Number(entry.name.slice(0, 6)) >= records.length) pending.push(group + '/' + entry.name);
  return { ...selected, head: records.at(-1)!.head, record: records.at(-1)!.record, records, pending, scope: 'local-committed-selection-not-runtime-adoption' as const };
}
export async function initializeGateway(options: { configFile: string; configSha256: string; output: string; actor: string; rationale: string; signal: AbortSignal }) {
  if (!preservationHash(options.configSha256) || !preservationText(options.actor, 200) || !preservationText(options.rationale, 2000)) fail();
  const source = await runtimeJson(path.resolve(options.configFile), options.signal, limits.configBytes), config = source.value;
  if (source.sha256 !== options.configSha256 || !isGatewayConfig(config)) fail();
  const directory = await reservePreservationOutput(options.output, [path.resolve(options.configFile)]);
  await runtimeWrite(path.join(directory, 'config.json'), source.data!, limits.configBytes);
  for (const group of ['records', 'requests', 'commits', 'admissions']) await mkdir(path.join(directory, group), { mode: 0o700 });
  await gatewayConfiguration(directory, options.configSha256, options.signal);
  const record: GatewayRecord = { schemaVersion: 'sodpub-frontend-gateway-record-1', gatewayId: config.gatewayId, configSha256: source.sha256,
    sequence: 0, previous: null, request: null, admission: null, changeId: null, requestedAt: new Date().toISOString(), actor: options.actor, rationale: options.rationale,
    selection: { mode: 'maintenance', targetId: null } };
  if (!isGatewayRecord(record)) fail();
  const stored = await runtimeWrite(file(directory, 'records', 0), encode(record), limits.recordBytes);
  await writeAtomicJson(file(directory, 'commits', 0), { schemaVersion: 'sodpub-frontend-gateway-commit-1', sequence: 0, recordSha256: stored.sha256 });
  const checked = await readGatewayState(directory, source.sha256, options.signal);
  return { directory, gatewayId: config.gatewayId, configSha256: source.sha256, head: checked.head, selection: checked.record.selection, runtime: 'not-started' };
}
/** Immutable sequence slots serialize competing changes without a mutable pointer that could roll a newer selection backwards. */
async function retain(filePath: string, bytes: Buffer, maximum: number, signal: AbortSignal) {
  const expected = { bytes: bytes.length, sha256: hash(bytes) };
  try { return await runtimeWrite(filePath, bytes, maximum); }
  catch {
    // An explicit repeat can finish the same complete intent; never rewrite a different or incomplete reservation.
    const existing = await runtimeJson(filePath, signal, maximum); if (!gatewaySame(proof(existing), expected)) fail(); return expected;
  }
}
export async function appendGatewayChange(options: { directory: string; configSha256: string; requestFile: string; requestSha256: string; signal: AbortSignal;
  beforeActivation?: (config: GatewayConfig, head: GatewayHead, signal: AbortSignal) => Promise<GatewayStatus> }) {
  if (!preservationHash(options.requestSha256)) fail();
  const raw = await runtimeJson(path.resolve(options.requestFile), options.signal, limits.requestBytes), request = raw.value;
  if (raw.sha256 !== options.requestSha256 || !isGatewayChange(request) || request.configSha256 !== options.configSha256) fail();
  const state = await readGatewayState(options.directory, options.configSha256, options.signal);
  if (request.gatewayId !== state.config.gatewayId || request.action === 'activate' && !state.config.targets.some(t => t.id === request.targetId)) fail();
  if (state.records.some(r => r.record.changeId === request.changeId && !gatewaySame(r.record.request, proof(raw)))) fail();
  const sequence = request.expectedHead.sequence + 1;
  const prior = state.records.find(r => r.head.sequence === sequence);
  if (prior) {
    if (!gatewaySame(prior.record.request, proof(raw))) fail();
    return { directory: state.root, head: prior.head, selectedHead: state.head, state: gatewaySame(prior.head, state.head) ? 'selection-already-committed' : 'selection-retained-superseded', runtimeAdoption: 'not-observed' };
  }
  if (!gatewaySame(state.head, request.expectedHead) || request.action === 'activate' && state.record.selection.mode !== 'maintenance') fail();
  await retain(file(state.root, 'requests', sequence), raw.data!, limits.requestBytes, options.signal);
  let admissionProof = null;
  if (request.action === 'activate') {
    if (!options.beforeActivation) fail();
    const fresh = await options.beforeActivation(state.config, state.head, options.signal);
    if (!admission(fresh, state.config, options.configSha256, state.head)) fail();
    const destination = file(state.root, 'admissions', sequence);
    try { await runtimeWrite(destination, encode(fresh), limits.statusBytes); }
    catch { /* An explicit same-request repeat may retain the original admission, but the fresh live check above is still required. */ }
    const retained = await runtimeJson(destination, options.signal, limits.statusBytes);
    if (!admission(retained.value, state.config, options.configSha256, state.head)) fail(); admissionProof = proof(retained);
  }
  const record = gatewayChangeRecord(request, proof(raw), admissionProof), bytes = encode(record), head = { sequence, sha256: hash(bytes) };
  options.signal.throwIfAborted();
  await retain(file(state.root, 'records', record.sequence), bytes, limits.recordBytes, options.signal);
  // A concurrent identical publication is idempotent; a different request cannot own this immutable sequence slot.
  await writeAtomicJson(file(state.root, 'commits', record.sequence), { schemaVersion: 'sodpub-frontend-gateway-commit-1', sequence: record.sequence, recordSha256: head.sha256 });
  const selected = await readGatewayState(state.root, options.configSha256, options.signal);
  if (!selected.records.some(r => gatewaySame(r.head, head))) fail();
  return { directory: state.root, head, selectedHead: selected.head, state: gatewaySame(head, selected.head) ? 'selection-committed' : 'selection-retained-superseded', runtimeAdoption: 'not-observed' };
}
