import { isApiDataInventory, type ApiDataInventory } from './apiDataSnapshots.js';
import { isNativeStartSource, nativeStartUuid, type NativeStartSource } from './nativeStartProtocol.js';
import { preservationHash, preservationText, isInstallationCapacity, type InstallationCapacity, type PreservationProof } from './installationPreservationProtocol.js';

export const NATIVE_REPLACEMENT_LIMITS = { requestBytes: 64 * 1024, metadataBytes: 128 * 1024, dataBytes: 8 * 1024 * 1024, operationMs: 4 * 60 * 60 * 1000 } as const;
export const NATIVE_REPLACEMENT_SCOPE = {
  execution: 'explicit-new-candidate-api-and-frontend', predecessor: 'verified-stopped-continuation-and-current-originals',
  data: 'independent-restored-copy-exact-content-plus-one-bound-restoration-receipt', compatibility: 'same-declared-version-no-transformation',
  controller: 'observed-api-core-lock-notices-not-loaded-module-attestation',
  oldInstallation: 'retained-and-not-started', routing: 'operator-managed', externalSystems: 'operator-reviewed-not-reconciled',
  automaticRetry: false, automaticRollback: false, forcedKill: false, ownershipRecovery: false, signature: 'none'
} as const;
export const NATIVE_REPLACEMENT_ACKNOWLEDGEMENTS = {
  exclusiveMaintenance: true, predecessorStopped: true, snapshotPreparedAfterStop: true, externalSystemsReviewed: true, oldInstallationRetained: true
} as const;
export type NativeReplacementRequest = {
  schemaVersion: 'sodpub-native-replacement-request-1'; replacementId: string; actor: string; rationale: string;
  predecessor: { directory: string; manifestSha256: string };
  candidate: { runtimeDirectory: string; runtimeSha256: string; assemblyDirectory: string };
  acknowledgements: typeof NATIVE_REPLACEMENT_ACKNOWLEDGEMENTS;
};
export type NativeReplacementPaths = { predecessor: string; candidateRuntime: string; candidateAssembly: string };
export type NativeReplacementAttempt = {
  schemaVersion: 'sodpub-native-replacement-attempt-1'; replacementId: string; at: string; actor: string; rationale: string;
  request: PreservationProof; requestBase: string; paths: NativeReplacementPaths;
  controller: { pid: number; node: string; platform: string; arch: string; version: string;
    software: { file: 'controller-software.json'; proof: PreservationProof; identitySha256: string } }; scope: typeof NATIVE_REPLACEMENT_SCOPE;
};
export type NativeReplacementBoundary = {
  schemaVersion: 'sodpub-native-replacement-boundary-1'; replacementId: string; at: string;
  request: PreservationProof; attempt: PreservationProof; admission: PreservationProof; childDirectory: 'run'; effects: 'possible';
};
export type NativeReplacementRestoration = { restorationId: string; snapshotId: string; manifestSha256: string; receiptSha256: string };
export type NativeReplacementDataLegacy = { directory: string; revision: string; inventory: ApiDataInventory };
export type NativeReplacementAdmissionLegacy = {
  schemaVersion: 'sodpub-native-replacement-admission-1'; replacementId: string; at: string; version: string;
  actor: string; rationale: string; request: PreservationProof; requestBase: string; paths: NativeReplacementPaths;
  predecessor: { source: NativeStartSource; startupId: string; sourceSha256: string; dataRevision: string };
  candidate: { source: NativeStartSource; sourceSha256: string; dataRevision: string; restoration: NativeReplacementRestoration };
  proofs: { continuation: PreservationProof; stationary: PreservationProof; stop: PreservationProof; predecessorAssembly: PreservationProof;
    runtime: PreservationProof; assembly: PreservationProof; materialization: PreservationProof; restoration: PreservationProof; data: PreservationProof };
  scope: typeof NATIVE_REPLACEMENT_SCOPE;
};
export type NativeReplacementReport = {
  schemaVersion: 'sodpub-native-replacement-report-1'; replacementId: string; at: string; phase: 'startup' | 'shutdown';
  state: 'listening-observed' | 'startup-unconfirmed' | 'stopped-confirmed' | 'stop-unconfirmed';
  request: PreservationProof; attempt: PreservationProof; admission: PreservationProof; boundary: PreservationProof;
  child: { directory: 'run'; report: 'native-start.json' | 'native-stop.json'; proof: PreservationProof; startupId: string };
  continuation: null | { file: 'run/native-continuation.json'; manifestSha256: string };
  scope: typeof NATIVE_REPLACEMENT_SCOPE;
};
export type NativeReplacementData = NativeReplacementDataLegacy | (NativeReplacementDataLegacy & {capacity:'research'});
export type NativeReplacementAdmission = NativeReplacementAdmissionLegacy | (Omit<NativeReplacementAdmissionLegacy,'schemaVersion'> & {schemaVersion:'sodpub-native-replacement-admission-2';capacity:'research'});
export const NATIVE_REPLACEMENT_CAPACITIES = {
  standard:{...NATIVE_REPLACEMENT_LIMITS,materializationBytes:32*1024**2,continuationBytes:8*1024**2,stationaryBytes:64*1024**2},
  research:{...NATIVE_REPLACEMENT_LIMITS,dataBytes:128*1024**2,materializationBytes:256*1024**2,continuationBytes:128*1024**2,stationaryBytes:256*1024**2}} as const;
export const nativeReplacementLimits=(capacity:InstallationCapacity)=>NATIVE_REPLACEMENT_CAPACITIES[capacity];
export const nativeReplacementCapacity=(value:NativeReplacementData|NativeReplacementAdmission):InstallationCapacity=>'capacity' in value?value.capacity:'standard';
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
const date = (v: unknown) => preservationText(v,40) && Number.isFinite(Date.parse(v));
const proof = (v: unknown, maximum = NATIVE_REPLACEMENT_LIMITS.metadataBytes): v is PreservationProof => object(v) && exact(v,['bytes','sha256'])
  && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= maximum && preservationHash(v.sha256);
const identity = (v: Record<string,unknown>) => nativeStartUuid(v.replacementId) && preservationText(v.actor,200) && preservationText(v.rationale,2000)
  && typeof v.actor === 'string' && v.actor.trim() === v.actor && typeof v.rationale === 'string' && v.rationale.trim() === v.rationale;
const scope = (v: unknown) => object(v) && exact(v,Object.keys(NATIVE_REPLACEMENT_SCOPE)) && Object.entries(NATIVE_REPLACEMENT_SCOPE).every(([k,value])=>v[k]===value);
export function isNativeReplacementRequest(v: unknown): v is NativeReplacementRequest {
  return object(v) && exact(v,['schemaVersion','replacementId','actor','rationale','predecessor','candidate','acknowledgements'])
    && v.schemaVersion==='sodpub-native-replacement-request-1' && identity(v)
    && object(v.predecessor) && exact(v.predecessor,['directory','manifestSha256']) && preservationText(v.predecessor.directory) && preservationHash(v.predecessor.manifestSha256)
    && object(v.candidate) && exact(v.candidate,['runtimeDirectory','runtimeSha256','assemblyDirectory']) && preservationText(v.candidate.runtimeDirectory)
    && preservationText(v.candidate.assemblyDirectory) && preservationHash(v.candidate.runtimeSha256)
    && object(v.acknowledgements) && exact(v.acknowledgements,Object.keys(NATIVE_REPLACEMENT_ACKNOWLEDGEMENTS))
    && Object.keys(NATIVE_REPLACEMENT_ACKNOWLEDGEMENTS).every(k=>object(v.acknowledgements)&&v.acknowledgements[k]===true);
}
export function isNativeReplacementRestoration(v: unknown): v is NativeReplacementRestoration {
  return object(v) && exact(v,['restorationId','snapshotId','manifestSha256','receiptSha256']) && nativeStartUuid(v.restorationId) && nativeStartUuid(v.snapshotId)
    && preservationHash(v.manifestSha256) && preservationHash(v.receiptSha256);
}
export function isNativeReplacementData(v: unknown): v is NativeReplacementData {
  const research=object(v)&&v.capacity==='research';
  return object(v) && exact(v,['directory','revision','inventory',...(research?['capacity']:[])]) && preservationText(v.directory) && preservationHash(v.revision) && isApiDataInventory(v.inventory,research?'research':'standard',research);
}
export function isNativeReplacementAttempt(v: unknown): v is NativeReplacementAttempt {
  return object(v) && exact(v,['schemaVersion','replacementId','at','actor','rationale','request','requestBase','paths','controller','scope'])
    && v.schemaVersion==='sodpub-native-replacement-attempt-1' && identity(v) && date(v.at) && proof(v.request,NATIVE_REPLACEMENT_LIMITS.requestBytes)
    && preservationText(v.requestBase) && object(v.paths) && exact(v.paths,['predecessor','candidateRuntime','candidateAssembly']) && Object.values(v.paths).every(p=>preservationText(p))
    && object(v.controller) && exact(v.controller,['pid','node','platform','arch','version','software']) && Number.isSafeInteger(v.controller.pid) && Number(v.controller.pid)>0
    && ['node','platform','arch','version'].every(k=>object(v.controller)&&preservationText(v.controller[k],80))
    && object(v.controller.software) && exact(v.controller.software,['file','proof','identitySha256']) && v.controller.software.file==='controller-software.json'
    && proof(v.controller.software.proof,1024*1024) && preservationHash(v.controller.software.identitySha256) && scope(v.scope);
}
export function isNativeReplacementBoundary(v: unknown): v is NativeReplacementBoundary {
  return object(v) && exact(v,['schemaVersion','replacementId','at','request','attempt','admission','childDirectory','effects'])
    && v.schemaVersion==='sodpub-native-replacement-boundary-1' && nativeStartUuid(v.replacementId) && date(v.at)
    && proof(v.request,NATIVE_REPLACEMENT_LIMITS.requestBytes) && proof(v.attempt) && proof(v.admission) && v.childDirectory==='run' && v.effects==='possible';
}
export function isNativeReplacementAdmission(v: unknown): v is NativeReplacementAdmission {
  const research=object(v)&&v.schemaVersion==='sodpub-native-replacement-admission-2'&&v.capacity==='research',limits=nativeReplacementLimits(research?'research':'standard');
  if (!object(v) || !exact(v,['schemaVersion','replacementId','at','version','actor','rationale','request','requestBase','paths','predecessor','candidate','proofs','scope',...(research?['capacity']:[])])
    || (v.schemaVersion!=='sodpub-native-replacement-admission-1'&&!research) || !identity(v) || !date(v.at) || !preservationText(v.version,40) || !proof(v.request,NATIVE_REPLACEMENT_LIMITS.requestBytes)
    || !preservationText(v.requestBase) || !object(v.paths) || !exact(v.paths,['predecessor','candidateRuntime','candidateAssembly']) || !Object.values(v.paths).every(p=>preservationText(p))
    || !object(v.predecessor) || !exact(v.predecessor,['source','startupId','sourceSha256','dataRevision']) || !isNativeStartSource(v.predecessor.source) || !nativeStartUuid(v.predecessor.startupId)
    || !preservationHash(v.predecessor.sourceSha256) || !preservationHash(v.predecessor.dataRevision)
    || !object(v.candidate) || !exact(v.candidate,['source','sourceSha256','dataRevision','restoration']) || !isNativeStartSource(v.candidate.source) || !preservationHash(v.candidate.sourceSha256)
    || !preservationHash(v.candidate.dataRevision) || !isNativeReplacementRestoration(v.candidate.restoration)
    || !object(v.proofs) || !exact(v.proofs,['continuation','stationary','stop','predecessorAssembly','runtime','assembly','materialization','restoration','data']) || !scope(v.scope)) return false;
  return proof(v.proofs.continuation,limits.continuationBytes) && proof(v.proofs.stationary,limits.stationaryBytes) && proof(v.proofs.stop,2*1024*1024)
    && proof(v.proofs.predecessorAssembly,2*1024*1024) && proof(v.proofs.runtime,2*1024*1024) && proof(v.proofs.assembly,2*1024*1024)
    && proof(v.proofs.materialization,limits.materializationBytes) && proof(v.proofs.restoration,16*1024) && proof(v.proofs.data,limits.dataBytes);
}
export function isNativeReplacementReport(v: unknown): v is NativeReplacementReport {
  if (!object(v) || !exact(v,['schemaVersion','replacementId','at','phase','state','request','attempt','admission','boundary','child','continuation','scope'])
    || v.schemaVersion!=='sodpub-native-replacement-report-1' || !nativeStartUuid(v.replacementId) || !date(v.at) || !['startup','shutdown'].includes(String(v.phase))
    || !proof(v.request,NATIVE_REPLACEMENT_LIMITS.requestBytes) || ![v.attempt,v.admission,v.boundary].every(p=>proof(p)) || !scope(v.scope)
    || !object(v.child) || !exact(v.child,['directory','report','proof','startupId']) || v.child.directory!=='run' || !nativeStartUuid(v.child.startupId) || !proof(v.child.proof,2*1024*1024)) return false;
  if (v.phase==='startup') return ['listening-observed','startup-unconfirmed'].includes(String(v.state)) && v.child.report==='native-start.json' && v.continuation===null;
  return ['stopped-confirmed','stop-unconfirmed'].includes(String(v.state)) && v.child.report==='native-stop.json'
    && (v.continuation===null || v.state==='stopped-confirmed' && object(v.continuation) && exact(v.continuation,['file','manifestSha256'])
      && v.continuation.file==='run/native-continuation.json' && preservationHash(v.continuation.manifestSha256));
}
/** Exact content continuity, including all old restoration histories. Only the one independently verified new receipt is additive. */
export function hasNativeReplacementDataContinuity(before: ApiDataInventory, after: ApiDataInventory, restoration: NativeReplacementRestoration, capacity: InstallationCapacity = 'standard'): boolean {
  if (!isInstallationCapacity(capacity) || !isApiDataInventory(before,capacity,capacity==='research') || !isApiDataInventory(after,capacity,capacity==='research') || !isNativeReplacementRestoration(restoration)) return false;
  const receiptPath='.api-data-restorations/'+restoration.restorationId+'.json', old=new Map(before.files.map(f=>[f.path,f]));
  if (old.has(receiptPath) || after.files.length!==before.files.length+1) return false;
  const receipt=after.files.find(f=>f.path===receiptPath);
  if (!receipt || receipt.sha256!==restoration.receiptSha256 || before.bytes+receipt.bytes!==after.bytes) return false;
  if (JSON.stringify(after.directories)!==JSON.stringify([...new Set([...before.directories,'.api-data-restorations'])].sort())) return false;
  return after.files.every(f=>f.path===receiptPath || old.has(f.path)&&old.get(f.path)!.bytes===f.bytes&&old.get(f.path)!.sha256===f.sha256);
}
